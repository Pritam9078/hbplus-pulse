import { router } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Image as ImageIcon,
  Save,
  Sparkles,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Button, Card, Input } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { saveMyProfile } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';

const FIELD_LABELS: Record<string, string> = {
  full_name: 'Full Name',
  avatar_url: 'Profile Photo URL',
  email: 'Official Email',
  phone: 'Phone Number',
  address: 'Address',
  city: 'City',
  state: 'State',
  country: 'Country',
  emergency_contact_name: 'Emergency Contact Name',
  emergency_contact_phone: 'Emergency Contact Number',
  professional_title: 'Professional Title',
  qualifications: 'Qualifications',
  certifications: 'Certifications',
  years_experience: 'Years of Experience',
  specializations: 'Specializations',
  professional_bio: 'Professional Bio',
  availability: 'Availability',
  working_hours: 'Working Hours',
};

export default function ProfileCompletionScreen() {
  const { isMobile } = useResponsive();
  const { profile, roles, profileCompletion } = useAuthStore();

  const roleSlug =
    profile?.requested_role_slug ?? roles[0]?.slug ?? 'staff';
  const isCoach = roleSlug === 'coach';
  const isNutritionist = roleSlug === 'nutritionist';
  const isSpecialist = isCoach || isNutritionist;

  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    avatar_url: profile?.avatar_url ?? '',
    phone: profile?.phone ?? '',
    date_of_birth: profile?.date_of_birth ?? '',
    gender: profile?.gender ?? '',
    address: profile?.address ?? '',
    city: profile?.city ?? '',
    state: profile?.state ?? '',
    country: profile?.country ?? '',
    emergency_contact_name: profile?.emergency_contact_name ?? '',
    emergency_contact_phone: profile?.emergency_contact_phone ?? '',
    professional_title: profile?.professional_title ?? '',
    qualifications: profile?.qualifications ?? '',
    certifications: profile?.certifications ?? '',
    years_experience:
      profile?.years_experience !== null && profile?.years_experience !== undefined
        ? String(profile.years_experience)
        : '',
    specializations: profile?.specializations ?? '',
    professional_bio: profile?.professional_bio ?? '',
    availability: profile?.availability ?? '',
    working_hours: profile?.working_hours ?? '',
  });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name ?? '',
      avatar_url: profile.avatar_url ?? '',
      phone: profile.phone ?? '',
      date_of_birth: profile.date_of_birth ?? '',
      gender: profile.gender ?? '',
      address: profile.address ?? '',
      city: profile.city ?? '',
      state: profile.state ?? '',
      country: profile.country ?? '',
      emergency_contact_name: profile.emergency_contact_name ?? '',
      emergency_contact_phone: profile.emergency_contact_phone ?? '',
      professional_title: profile.professional_title ?? '',
      qualifications: profile.qualifications ?? '',
      certifications: profile.certifications ?? '',
      years_experience:
        profile.years_experience !== null && profile.years_experience !== undefined
          ? String(profile.years_experience)
          : '',
      specializations: profile.specializations ?? '',
      professional_bio: profile.professional_bio ?? '',
      availability: profile.availability ?? '',
      working_hours: profile.working_hours ?? '',
    });
  }, [profile]);

  const pct =
    profileCompletion?.completion_pct ?? profile?.profile_completion_pct ?? 0;
  const missingFields = profileCompletion?.missing_fields ?? [];
  const completedSections = profileCompletion?.completed_sections ?? [];

  const checklistSections = useMemo(() => {
    const base = [
      {
        title: 'Identity & Contact',
        fields: ['full_name', 'avatar_url', 'phone'],
      },
      {
        title: 'Location',
        fields: ['address', 'city', 'state', 'country'],
      },
      {
        title: 'Emergency Contact',
        fields: ['emergency_contact_name', 'emergency_contact_phone'],
      },
    ];
    if (isSpecialist) {
      base.push(
        {
          title: 'Professional Credentials',
          fields: [
            'professional_title',
            'qualifications',
            'certifications',
            'years_experience',
            'specializations',
            'professional_bio',
          ],
        },
        {
          title: 'Schedule & Availability',
          fields: ['availability', 'working_hours'],
        }
      );
    }
    return base;
  }, [isSpecialist]);

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleGenerateAvatar = () => {
    const safeName = encodeURIComponent(form.full_name.trim() || 'HB Plus');
    setField(
      'avatar_url',
      `https://ui-avatars.com/api/?name=${safeName}&background=6C66D2&color=ffffff&size=256`
    );
  };

  const validateAllMandatory = () => {
    const errs: Record<string, string> = {};
    const requiredKeys = checklistSections.flatMap((s) => s.fields);
    requiredKeys.forEach((key) => {
      const val = String(form[key as keyof typeof form] ?? '').trim();
      if (!val) {
        errs[key] = `${FIELD_LABELS[key] ?? key} is required.`;
      }
    });
    if (
      isSpecialist &&
      form.years_experience.trim() &&
      (!Number.isFinite(Number(form.years_experience)) ||
        Number(form.years_experience) < 0)
    ) {
      errs.years_experience = 'Enter a valid non-negative number of years.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (strictComplete: boolean) => {
    setFeedback(null);
    if (strictComplete && !validateAllMandatory()) {
      setFeedback({
        tone: 'err',
        text: 'Please fill all highlighted mandatory fields to reach 100% profile completion.',
      });
      return;
    }

    setSaving(true);
    const res = await saveMyProfile({
      ...form,
      years_experience: form.years_experience.trim()
        ? Number.parseInt(form.years_experience, 10)
        : null,
    });
    setSaving(false);

    if (!res.ok) {
      setFeedback({
        tone: 'err',
        text: res.error ?? 'Failed to save profile changes.',
      });
      return;
    }

    if (res.status === 'active') {
      setFeedback({
        tone: 'ok',
        text: 'Profile 100% complete! Your HB+ Pulse workspace is now fully activated.',
      });
    } else if (res.completionPct === 100) {
      setFeedback({
        tone: 'ok',
        text: 'Profile reached 100% and is saved! Full actions will unlock automatically once an Admin approves your account.',
      });
    } else {
      setFeedback({
        tone: 'ok',
        text: `Progress saved (${res.completionPct ?? 0}% complete). Complete the remaining fields anytime.`,
      });
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Complete Your HB+ Profile</Text>
          <Text style={styles.subtitle}>
            Role: <Text style={styles.roleBold}>{roleSlug.toUpperCase()}</Text> •
            100% completion + Admin approval are required to activate operational
            actions.
          </Text>
        </View>
        <Badge
          label={`${pct}% Complete`}
          tone={pct === 100 ? 'success' : 'primary'}
        />
      </View>

      {/* Progress & Section Checklist Card */}
      <Card variant="elevated" padding="xl" style={styles.progressCard}>
        <View style={styles.progressHead}>
          <Text style={styles.sectionTitle}>Server-Verified Completion Progress</Text>
          <Text style={styles.pctText}>{pct}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.max(3, pct)}%`,
                backgroundColor: pct === 100 ? colors.success : colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.checklistRow}>
          {checklistSections.map((sec) => {
            const done =
              completedSections.includes(sec.title) ||
              (pct === 100 &&
                missingFields.length === 0 &&
                Boolean(profile?.is_profile_complete));
            return (
              <View key={sec.title} style={styles.checkItem}>
                {done ? (
                  <CheckCircle2 size={16} color={colors.success} />
                ) : (
                  <Circle size={16} color={colors.textMuted} />
                )}
                <Text
                  style={[styles.checkLabel, done && styles.checkLabelDone]}
                >
                  {sec.title}
                </Text>
              </View>
            );
          })}
        </View>

        {missingFields.length > 0 && (
          <View style={styles.missingWrap}>
            <AlertCircle size={15} color={colors.warning} />
            <Text style={styles.missingText}>
              Missing mandatory fields:{' '}
              {missingFields.map((f) => FIELD_LABELS[f] ?? f).join(', ')}
            </Text>
          </View>
        )}
      </Card>

      {feedback && (
        <Card
          variant={feedback.tone === 'ok' ? 'cyan' : 'blush'}
          padding="md"
        >
          <Text
            style={{
              ...typography.bodyMedium,
              color:
                feedback.tone === 'ok' ? colors.textOnSecondary : colors.danger,
            }}
          >
            {feedback.text}
          </Text>
        </Card>
      )}

      {/* 1. Identity & Contact */}
      <Card variant="elevated" padding="xl" style={styles.formCard}>
        <Text style={styles.sectionTitle}>1. Identity & Contact Information</Text>
        <View style={styles.avatarRow}>
          <Avatar
            name={form.full_name || 'HB+'}
            uri={form.avatar_url || null}
            size={56}
          />
          <View style={isMobile ? styles.fullInput : styles.photoInputWrap}>
            <Input
              label="Profile Photo URL *"
              placeholder="https://... or generate an HB+ avatar"
              value={form.avatar_url}
              onChangeText={(v) => setField('avatar_url', v)}
              leftIcon={<ImageIcon size={15} color={colors.textMuted} />}
              error={fieldErrors.avatar_url}
            />
          </View>
          <Button
            title="Use HB+ Avatar"
            variant="outline"
            size="sm"
            onPress={handleGenerateAvatar}
          />
        </View>

        <View style={styles.grid}>
          <Input
            label="Full Name *"
            value={form.full_name}
            onChangeText={(v) => setField('full_name', v)}
            error={fieldErrors.full_name}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
          <Input
            label="Official Email *"
            value={profile?.email ?? ''}
            editable={false}
            hint="Verified @hbplus.fit email (non-editable)"
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
          <Input
            label="Phone Number *"
            placeholder="+91 98765 43210"
            value={form.phone}
            onChangeText={(v) => setField('phone', v)}
            error={fieldErrors.phone}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
          <Input
            label="Date of Birth (Optional)"
            placeholder="YYYY-MM-DD"
            value={form.date_of_birth}
            onChangeText={(v) => setField('date_of_birth', v)}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
          <Input
            label="Gender (Optional)"
            placeholder="Optional"
            value={form.gender}
            onChangeText={(v) => setField('gender', v)}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
        </View>
      </Card>

      {/* 2. Address & Emergency Contact */}
      <Card variant="elevated" padding="xl" style={styles.formCard}>
        <Text style={styles.sectionTitle}>2. Location & Emergency Contact</Text>
        <Input
          label="Address *"
          placeholder="Street address"
          value={form.address}
          onChangeText={(v) => setField('address', v)}
          error={fieldErrors.address}
        />
        <View style={styles.grid}>
          <Input
            label="City *"
            value={form.city}
            onChangeText={(v) => setField('city', v)}
            error={fieldErrors.city}
            containerStyle={isMobile ? styles.fullInput : styles.thirdInput}
          />
          <Input
            label="State *"
            value={form.state}
            onChangeText={(v) => setField('state', v)}
            error={fieldErrors.state}
            containerStyle={isMobile ? styles.fullInput : styles.thirdInput}
          />
          <Input
            label="Country *"
            value={form.country}
            onChangeText={(v) => setField('country', v)}
            error={fieldErrors.country}
            containerStyle={isMobile ? styles.fullInput : styles.thirdInput}
          />
        </View>

        <View style={styles.grid}>
          <Input
            label="Emergency Contact Name *"
            value={form.emergency_contact_name}
            onChangeText={(v) => setField('emergency_contact_name', v)}
            error={fieldErrors.emergency_contact_name}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
          <Input
            label="Emergency Contact Number *"
            value={form.emergency_contact_phone}
            onChangeText={(v) => setField('emergency_contact_phone', v)}
            error={fieldErrors.emergency_contact_phone}
            containerStyle={isMobile ? styles.fullInput : styles.halfInput}
          />
        </View>
      </Card>

      {/* 3. Role-Specific Specialist Fields (Coach / Nutritionist) */}
      {isSpecialist && (
        <Card variant="elevated" padding="xl" style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            3. {isCoach ? 'Coach' : 'Nutritionist'} Credentials & Schedule
          </Text>
          <View style={styles.grid}>
            <Input
              label="Professional Title *"
              placeholder={
                isCoach
                  ? 'e.g. Certified Strength & Mobility Coach'
                  : 'e.g. Clinical & Gut Health Nutritionist'
              }
              value={form.professional_title}
              onChangeText={(v) => setField('professional_title', v)}
              error={fieldErrors.professional_title}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label="Years of Experience *"
              keyboardType="numeric"
              placeholder="e.g. 5"
              value={form.years_experience}
              onChangeText={(v) => setField('years_experience', v)}
              error={fieldErrors.years_experience}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label="Qualifications *"
              placeholder="e.g. B.Sc Sports Science / M.Sc Clinical Nutrition"
              value={form.qualifications}
              onChangeText={(v) => setField('qualifications', v)}
              error={fieldErrors.qualifications}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label="Certifications *"
              placeholder="e.g. ACE-CPT, CSCS / Registered Dietitian"
              value={form.certifications}
              onChangeText={(v) => setField('certifications', v)}
              error={fieldErrors.certifications}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label={
                isCoach
                  ? 'Areas of Specialization *'
                  : 'Nutrition Specializations *'
              }
              placeholder={
                isCoach
                  ? 'Strength, Mobility, Post-Rehab'
                  : 'Gut Health, Metabolic Reset, Sports Nutrition'
              }
              value={form.specializations}
              onChangeText={(v) => setField('specializations', v)}
              error={fieldErrors.specializations}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label="Availability *"
              placeholder="e.g. Mon-Fri"
              value={form.availability}
              onChangeText={(v) => setField('availability', v)}
              error={fieldErrors.availability}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
            <Input
              label="Working Hours *"
              placeholder="e.g. 08:00 AM - 05:00 PM IST"
              value={form.working_hours}
              onChangeText={(v) => setField('working_hours', v)}
              error={fieldErrors.working_hours}
              containerStyle={isMobile ? styles.fullInput : styles.halfInput}
            />
          </View>
          <Input
            label="Professional Bio *"
            placeholder="Brief clinical/coaching background and approach..."
            multiline
            numberOfLines={3}
            value={form.professional_bio}
            onChangeText={(v) => setField('professional_bio', v)}
            error={fieldErrors.professional_bio}
          />
        </Card>
      )}

      {/* Save / Complete Actions */}
      <View style={styles.actionsRow}>
        <Button
          title="Save Progress & Continue Later"
          variant="outline"
          loading={saving}
          leftIcon={<Save size={15} color={colors.textPrimary} />}
          onPress={() => handleSave(false)}
        />
        <Button
          title={
            profile?.status === 'active'
              ? 'Update Active Profile'
              : 'Save & Validate 100% Completion'
          }
          variant="primary"
          loading={saving}
          leftIcon={<Sparkles size={15} color={colors.textOnPrimary} />}
          onPress={() => handleSave(true)}
        />
        <Button
          title="Back to Dashboard"
          variant="ghost"
          onPress={() => router.replace('/(workspace)')}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.section,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
  },
  containerMobile: { padding: spacing.md, gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary },
  roleBold: { fontFamily: fontFamilies.heading, color: colors.primary },
  progressCard: { gap: spacing.md },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  pctText: { ...typography.h2, color: colors.primary },
  progressTrack: {
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: radii.pill },
  checklistRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  checkItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkLabel: { ...typography.caption, color: colors.textSecondary },
  checkLabelDone: {
    color: colors.success,
    fontFamily: fontFamilies.heading,
  },
  missingWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.warningSoft,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  missingText: { ...typography.caption, flex: 1, color: colors.warning },
  formCard: { gap: spacing.md },
  avatarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
  },
  photoInputWrap: { flex: 1, minWidth: 200, gap: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  halfInput: { flex: 1, minWidth: 230 },
  thirdInput: { flex: 1, minWidth: 160 },
  fullInput: { width: '100%', gap: spacing.xs },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});

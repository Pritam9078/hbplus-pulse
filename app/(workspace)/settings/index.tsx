import { router } from 'expo-router';
import { Building2, LogOut, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Avatar, Badge, Button, Card, Input } from '@/components/common';
import { ALLOWED_EMAIL_DOMAIN } from '@/constants/app';
import { PermissionGate, RoleBadge } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { signOutUser } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography } from '@/theme';
import type { Department } from '@/types/database';

export default function SettingsProfileScreen() {
  const { isMobile } = useResponsive();
  const { profile, roles, permissions } = useAuthStore();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newDeptName, setNewDeptName] = useState('');
  const [requireApproval, setRequireApproval] = useState(true);
  const [orgName, setOrgName] = useState('HB+ Wellness Operations');
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!supabase) return;
      const [deptRes, orgRes] = await Promise.all([
        supabase.from('departments').select('*').order('name'),
        supabase.from('organization_settings').select('*').limit(1).maybeSingle(),
      ]);
      setDepartments((deptRes.data ?? []) as Department[]);
      if (orgRes.data) {
        setSettingsId(orgRes.data.id);
        setOrgName(orgRes.data.org_name);
        setRequireApproval(Boolean(orgRes.data.require_admin_approval));
      }
    }
    load();
  }, []);

  const handleSaveOrgSettings = async () => {
    if (!supabase || !settingsId || !profile) return;
    const { error } = await supabase
      .from('organization_settings')
      .update({
        org_name: orgName.trim() || 'HB+ Wellness Operations',
        require_admin_approval: requireApproval,
        updated_by: profile.id,
      })
      .eq('id', settingsId);
    setFeedback(error ? error.message : 'Organization access policy updated.');
  };

  const handleCreateDepartment = async () => {
    if (!supabase || !newDeptName.trim()) return;
    const slug = newDeptName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');
    const { error } = await supabase.from('departments').insert({
      name: newDeptName.trim(),
      slug,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setNewDeptName('');
    const { data } = await supabase.from('departments').select('*').order('name');
    setDepartments((data ?? []) as Department[]);
  };

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <Text style={styles.title}>Profile & System Settings</Text>

      {feedback && (
        <Card variant="cyan" padding="md">
          <Text style={{ ...typography.bodyMedium, color: colors.textOnSecondary }}>
            {feedback}
          </Text>
        </Card>
      )}

      {/* My Profile Card */}
      <Card variant="elevated" padding={isMobile ? 'lg' : 'xl'} style={styles.card}>
        <View style={styles.profileRow}>
          <Avatar
            name={profile?.full_name ?? 'HB+'}
            uri={profile?.avatar_url}
            size={64}
          />
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{profile?.full_name}</Text>
            <Text style={styles.email}>{profile?.email}</Text>
            <View style={styles.badges}>
              {roles.map((r) => (
                <RoleBadge key={r.id} slug={r.slug} name={r.name} />
              ))}
              <Badge label={`Status: ${profile?.status ?? 'active'}`} tone="success" />
            </View>
          </View>
          <Button
            title="Sign Out"
            variant="outline"
            size="sm"
            fullWidth={isMobile}
            leftIcon={<LogOut size={15} color={colors.danger} />}
            onPress={handleSignOut}
          />
        </View>

        <View style={styles.metaGrid}>
          <Text style={styles.metaItem}>
            Department: {profile?.department_name ?? 'General'}
          </Text>
          <Text style={styles.metaItem}>
            Last Login: {profile?.last_login_at?.slice(0, 16).replace('T', ' ') ?? 'Now'}
          </Text>
          <Text style={styles.metaItem}>
            Allowed Domain: @{ALLOWED_EMAIL_DOMAIN} (Server Enforced)
          </Text>
          <Text style={styles.metaItem}>
            Active Permissions ({permissions.length}): {permissions.slice(0, 8).join(', ')}
            {permissions.length > 8 ? '...' : ''}
          </Text>
        </View>
      </Card>

      {/* Admin Organization & Department Settings */}
      <PermissionGate permission={PERMISSIONS.SETTINGS_MANAGE} mode="write">
        <Card variant="elevated" padding="xl" style={styles.card}>
          <View style={styles.sectionHead}>
            <ShieldCheck size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Organization & Security Policies</Text>
          </View>

          <Input
            label="Organization Display Name"
            value={orgName}
            onChangeText={setOrgName}
          />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Require Admin Approval for New Signups</Text>
              <Text style={styles.switchSub}>
                New @{ALLOWED_EMAIL_DOMAIN} accounts enter Pending status until approved.
              </Text>
            </View>
            <Switch value={requireApproval} onValueChange={setRequireApproval} />
          </View>

          <Button
            title="Save Access Policy"
            variant="primary"
            size="sm"
            onPress={handleSaveOrgSettings}
          />
        </Card>

        <Card variant="elevated" padding="xl" style={styles.card}>
          <View style={styles.sectionHead}>
            <Building2 size={18} color={colors.primary} />
            <Text style={styles.sectionTitle}>Departments</Text>
          </View>
          <View style={styles.deptRow}>
            {departments.map((d) => (
              <Badge key={d.id} label={d.name} tone="cyan" />
            ))}
          </View>
          <View style={styles.addDeptRow}>
            <Input
              placeholder="New department name..."
              value={newDeptName}
              onChangeText={setNewDeptName}
              containerStyle={{ flex: 1 }}
            />
            <Button
              title="Add Department"
              variant="secondary"
              size="md"
              onPress={handleCreateDepartment}
            />
          </View>
        </Card>
      </PermissionGate>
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
  title: { ...typography.h1, color: colors.textPrimary },
  card: { gap: spacing.md },
  profileRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.lg },
  profileInfo: { flex: 1, minWidth: 180, gap: 4 },
  name: { ...typography.h2, color: colors.textPrimary },
  email: { ...typography.bodyMedium, color: colors.primary },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 4 },
  metaGrid: { gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: spacing.md },
  metaItem: { ...typography.caption, color: colors.textSecondary },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  switchTitle: { ...typography.bodyMedium, color: colors.textPrimary },
  switchSub: { ...typography.caption, color: colors.textSecondary },
  deptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  addDeptRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
});

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Lock, Mail, Plus, Shield, UserCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { Badge, Button, Card, Input, LoadingState } from '@/components/common';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES } from '@/constants/app';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { hasPermission, canPerformWriteAction, PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { hydrateSessionContext } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import type { Permission, Role } from '@/types/rbac';
import { isAllowedCompanyEmail } from '@/utils/domain';

const createRoleSchema = z.object({
  name: z.string().trim().min(2, 'Role name is required.'),
  description: z.string().trim().optional(),
});

const assignByEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .refine((val) => isAllowedCompanyEmail(val), {
      message: AUTH_MESSAGES.DOMAIN_RESTRICTED,
    }),
});

type CreateRoleValues = z.infer<typeof createRoleSchema>;
type AssignByEmailValues = z.infer<typeof assignByEmailSchema>;

function RolesPermissionsContent() {
  const { isMobile } = useResponsive();
  const { session, profile, roles: userRoles, permissions: userPerms } = useAuthStore();
  const authUser = profile ? { profile, roles: userRoles, permissions: userPerms } : null;
  const canManageMatrix = canPerformWriteAction(authUser, PERMISSIONS.PERMISSIONS_MANAGE);
  const canUpdateUsers = canPerformWriteAction(authUser, PERMISSIONS.USERS_UPDATE);
  const isSuperAdmin = userRoles.some((r) => r.slug === 'super_admin');

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermSet, setRolePermSet] = useState<Set<string>>(new Set());
  const [roleUserCounts, setRoleUserCounts] = useState<Record<string, number>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoleValues>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { name: '', description: '' },
  });

  const {
    control: emailControl,
    handleSubmit: handleEmailSubmit,
    reset: resetEmailForm,
    formState: { errors: emailErrors, isSubmitting: isAssigningEmail },
  } = useForm<AssignByEmailValues>({
    resolver: zodResolver(assignByEmailSchema),
    defaultValues: { email: '' },
  });

  const loadRbac = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [rolesRes, permsRes, rpRes, urRes] = await Promise.all([
      supabase.from('roles').select('*').order('is_protected', { ascending: false }).order('name'),
      supabase.from('permissions').select('*').order('module').order('key'),
      supabase.from('role_permissions').select('role_id, permission_id'),
      supabase.from('user_roles').select('role_id'),
    ]);

    const rList = ((rolesRes.data ?? []) as Role[]).sort((a, b) => {
      if (a.slug === 'super_admin') return -1;
      if (b.slug === 'super_admin') return 1;
      if (a.slug === 'admin') return -1;
      if (b.slug === 'admin') return 1;
      return a.name.localeCompare(b.name);
    });
    const pList = (permsRes.data ?? []) as Permission[];
    const rpRows = (rpRes.data ?? []) as Array<{ role_id: string; permission_id: string }>;
    const urRows = (urRes.data ?? []) as Array<{ role_id: string }>;

    const pairSet = new Set(rpRows.map((x) => `${x.role_id}:${x.permission_id}`));
    const counts: Record<string, number> = {};
    urRows.forEach((row) => {
      counts[row.role_id] = (counts[row.role_id] ?? 0) + 1;
    });

    setRoles(rList);
    setPermissions(pList);
    setRolePermSet(pairSet);
    setRoleUserCounts(counts);
    if (rList.length > 0 && !selectedRoleId) {
      setSelectedRoleId(rList[0].id);
    }
    setLoading(false);
  }, [selectedRoleId]);

  useEffect(() => {
    loadRbac();
  }, [loadRbac]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId);

  const selectedRoleGrantedCount = useMemo(() => {
    if (!selectedRole) return 0;
    return permissions.filter((p) => rolePermSet.has(`${selectedRole.id}:${p.id}`)).length;
  }, [selectedRole, permissions, rolePermSet]);

  const handleTogglePermission = async (permId: string) => {
    if (!supabase || !selectedRole) return;
    setFeedback(null);

    const key = `${selectedRole.id}:${permId}`;
    const currentlyEnabled = rolePermSet.has(key);

    const { error } = await supabase.rpc('admin_toggle_role_permission', {
      target_role_id: selectedRole.id,
      target_permission_id: permId,
      enable: !currentlyEnabled,
    });

    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }

    const updated = new Set(rolePermSet);
    if (currentlyEnabled) updated.delete(key);
    else updated.add(key);
    setRolePermSet(updated);
    await hydrateSessionContext(session);
  };

  const onCreateRole = async (values: CreateRoleValues) => {
    if (!supabase) return;
    setFeedback(null);
    const slug = values.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');

    const { data, error } = await supabase
      .from('roles')
      .insert({
        name: values.name.trim(),
        slug,
        description: values.description?.trim() || 'Custom configurable HB+ role',
        is_system: false,
        is_protected: false,
      })
      .select()
      .single();

    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    reset();
    setShowCreate(false);
    if (data?.id) setSelectedRoleId(data.id);
    setFeedback({ tone: 'ok', text: `Created custom role "${values.name.trim()}".` });
    await loadRbac();
  };

  const onAssignByEmail = async (values: AssignByEmailValues) => {
    if (!supabase || !selectedRole) return;
    setFeedback(null);

    const cleanEmail = values.email.trim().toLowerCase();
    if (!isAllowedCompanyEmail(cleanEmail)) {
      setFeedback({ tone: 'err', text: AUTH_MESSAGES.DOMAIN_RESTRICTED });
      return;
    }

    const { data, error } = await supabase.rpc('admin_assign_role_by_email', {
      target_email: cleanEmail,
      target_role_id: selectedRole.id,
    });

    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }

    const res = data as { mode?: string; email?: string; role?: string } | null;
    resetEmailForm();
    setFeedback({
      tone: 'ok',
      text:
        res?.mode === 'invited_pending_login'
          ? `Pre-assigned ${selectedRole.name} to ${cleanEmail}. Role activates automatically when they sign in with Google or official email.`
          : `Assigned ${selectedRole.name} to ${cleanEmail} and updated live permissions.`,
    });
    await loadRbac();
  };

  if (loading) {
    return <LoadingState message="Loading Roles & Permission Matrix..." />;
  }

  const modules = Array.from(new Set(permissions.map((p) => p.module)));

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.title, isMobile && styles.titleMobile]}>
            Roles & Permission Matrix
          </Text>
          <Text style={styles.subtitle}>
            Dynamic database-driven RBAC. Roles can only be assigned to verified @
            {ALLOWED_EMAIL_DOMAIN} accounts.
          </Text>
        </View>
        <PermissionGate permission={PERMISSIONS.ROLES_CREATE} mode="write">
          <Button
            title={showCreate ? 'Cancel' : 'Create Custom Role'}
            variant="primary"
            size="sm"
            leftIcon={<Plus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowCreate((s) => !s)}
          />
        </PermissionGate>
      </View>

      {feedback && (
        <Card variant={feedback.tone === 'ok' ? 'cyan' : 'blush'} padding="md">
          <Text
            style={{
              ...typography.bodyMedium,
              color: feedback.tone === 'ok' ? colors.textOnSecondary : colors.danger,
            }}
          >
            {feedback.text}
          </Text>
        </Card>
      )}

      {showCreate && (
        <Card variant="elevated" padding="xl" style={styles.createCard}>
          <Text style={styles.sectionTitle}>Create Custom Role</Text>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Role Name"
                placeholder="e.g. Senior Physiotherapist"
                value={value}
                onChangeText={onChange}
                error={errors.name?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Description"
                placeholder="Scope of access for this role"
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
          <Button
            title="Save Role"
            variant="primary"
            loading={isSubmitting}
            onPress={() => handleSubmit(onCreateRole)()}
          />
        </Card>
      )}

      {/* Role Directory */}
      <View style={styles.roleCardsRow}>
        {roles.map((role) => {
          const active = role.id === selectedRoleId;
          const count = roleUserCounts[role.id] ?? 0;
          return (
            <Pressable
              key={role.id}
              onPress={() => setSelectedRoleId(role.id)}
              style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 210 }}
            >
              <Card
                variant={active ? 'cyan' : 'elevated'}
                padding="lg"
                style={[styles.roleCard, active && styles.roleCardActive]}
              >
                <View style={styles.roleCardTop}>
                  <View style={styles.roleTitleWrap}>
                    <Shield size={16} color={colors.primary} />
                    <Text style={styles.roleName}>{role.name}</Text>
                  </View>
                  {role.is_protected && <Lock size={14} color={colors.textSecondary} />}
                </View>
                <Text style={styles.roleDesc} numberOfLines={2}>
                  {role.description ?? 'Custom role'}
                </Text>
                <View style={styles.roleMetaRow}>
                  <Badge
                    label={`${count} ${count === 1 ? 'user' : 'users'}`}
                    tone={active ? 'primary' : 'neutral'}
                  />
                  <Badge
                    label={role.is_system ? 'System' : 'Custom'}
                    tone={role.is_protected ? 'primary' : 'cyan'}
                  />
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      {/* Official @hbplus.fit Email Role Assignment */}
      {selectedRole && canUpdateUsers && (
        <Card variant="elevated" padding="xl" style={styles.assignEmailCard}>
          <View style={styles.assignHeader}>
            <UserCheck size={18} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                Assign "{selectedRole.name}" by Official @{ALLOWED_EMAIL_DOMAIN} Email
              </Text>
              <Text style={styles.subtitle}>
                Only official @{ALLOWED_EMAIL_DOMAIN} email addresses are accepted (enforced by
                database trigger and RPC).
              </Text>
            </View>
          </View>

          <View style={styles.assignEmailRow}>
            <Controller
              control={emailControl}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  placeholder={`employee@${ALLOWED_EMAIL_DOMAIN}`}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  leftIcon={<Mail size={16} color={colors.textMuted} />}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={emailErrors.email?.message}
                  containerStyle={{ flex: 1, minWidth: isMobile ? 0 : 240, width: isMobile ? '100%' : undefined }}
                />
              )}
            />
            <Button
              title={`Assign ${selectedRole.name}`}
              variant="primary"
              loading={isAssigningEmail}
              disabled={selectedRole.is_protected && !isSuperAdmin}
              onPress={() => handleEmailSubmit(onAssignByEmail)()}
            />
          </View>
        </Card>
      )}

      {/* Selected Role Permission Matrix */}
      {selectedRole && (
        <Card variant="elevated" padding="xl" style={styles.matrixCard}>
          <View style={styles.matrixHeader}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.matrixTitleRow}>
                <Text style={styles.sectionTitle}>
                  Permissions for {selectedRole.name}
                </Text>
                <Badge
                  label={`${selectedRoleGrantedCount} / ${permissions.length} Granted`}
                  tone="primary"
                />
              </View>
              <Text style={styles.subtitle}>
                {selectedRole.slug === 'super_admin'
                  ? 'Super Admin retains immutable full system permissions.'
                  : selectedRole.is_protected && !isSuperAdmin
                    ? 'Protected role — only Super Admin can modify.'
                    : canManageMatrix
                      ? 'Tap any permission below to grant or revoke it in real time.'
                      : 'Read-only permission view.'}
              </Text>
            </View>
          </View>

          <View style={styles.moduleStack}>
            {modules.map((mod) => {
              const modPerms = permissions.filter((p) => p.module === mod);
              return (
                <View key={mod} style={styles.moduleGroup}>
                  <Text style={styles.moduleTitle}>{mod}</Text>
                  <View style={styles.permsWrap}>
                    {modPerms.map((perm) => {
                      const enabled = rolePermSet.has(`${selectedRole.id}:${perm.id}`);
                      const locked =
                        !canManageMatrix ||
                        selectedRole.slug === 'super_admin' ||
                        (selectedRole.is_protected && !isSuperAdmin);
                      return (
                        <Pressable
                          key={perm.id}
                          disabled={locked}
                          onPress={() => handleTogglePermission(perm.id)}
                          style={[
                            isMobile ? styles.permChipMobile : styles.permChip,
                            enabled && styles.permChipEnabled,
                            locked && styles.permChipLocked,
                          ]}
                        >
                          <View
                            style={[
                              styles.permCheck,
                              enabled && styles.permCheckEnabled,
                            ]}
                          >
                            {enabled && <Check size={11} color={colors.textOnPrimary} />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.permLabel,
                                enabled && styles.permLabelEnabled,
                              ]}
                            >
                              {perm.label}
                            </Text>
                            <Text style={styles.permKey}>{perm.key}</Text>
                          </View>
                          <View
                            style={[
                              styles.stateTag,
                              enabled ? styles.stateTagOn : styles.stateTagOff,
                            ]}
                          >
                            <Text
                              style={[
                                styles.stateTagText,
                                enabled ? styles.stateTagTextOn : styles.stateTagTextOff,
                              ]}
                            >
                              {enabled ? 'ON' : 'OFF'}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      )}
    </ScrollView>
  );
}

export default function RolesPermissionsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.ROLES_READ}>
      <RolesPermissionsContent />
    </ProtectedRoute>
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
  titleMobile: { fontSize: 21, lineHeight: 27 },
  subtitle: { ...typography.body, color: colors.textSecondary },
  createCard: { gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  roleCardsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  roleCard: { gap: spacing.sm },
  roleCardActive: { borderColor: colors.primary, borderWidth: 1.5 },
  roleCardTop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  roleTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  roleName: { ...typography.h3, fontSize: 15, color: colors.textPrimary },
  roleDesc: { ...typography.caption, color: colors.textSecondary, minHeight: 32 },
  roleMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  assignEmailCard: { gap: spacing.md },
  assignHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  assignEmailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  matrixCard: { gap: spacing.lg },
  matrixHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  matrixTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  moduleStack: { gap: spacing.lg },
  moduleGroup: { gap: spacing.sm },
  moduleTitle: { ...typography.overline, color: colors.primary },
  permsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  permChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minWidth: 250,
    flexGrow: 1,
    maxWidth: 340,
  },
  permChipMobile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    width: '100%',
  },
  permChipEnabled: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  permChipLocked: {
    opacity: 0.78,
  },
  permCheck: {
    width: 18,
    height: 18,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCheckEnabled: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  permLabel: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textPrimary,
  },
  permLabelEnabled: { color: colors.primary },
  permKey: { fontFamily: fontFamilies.body, fontSize: 11, color: colors.textMuted },
  stateTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  stateTagOn: { backgroundColor: colors.primary },
  stateTagOff: { backgroundColor: colors.borderSubtle },
  stateTagText: { fontFamily: fontFamilies.headingBold, fontSize: 10 },
  stateTagTextOn: { color: colors.textOnPrimary },
  stateTagTextOff: { color: colors.textMuted },
});

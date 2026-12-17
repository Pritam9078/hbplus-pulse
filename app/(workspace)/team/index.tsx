import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Search, ShieldAlert, UserPlus, XCircle } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import { ALLOWED_EMAIL_DOMAIN, AUTH_MESSAGES, type AccountStatus } from '@/constants/app';
import { PermissionGate, ProtectedRoute, RoleBadge } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import type { Department } from '@/types/database';
import type { Role, UserProfile } from '@/types/rbac';
import { isAllowedCompanyEmail } from '@/utils/domain';

interface TeamMemberRow extends UserProfile {
  assignedRoles: Role[];
}

const inviteSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email.')
    .refine((v) => isAllowedCompanyEmail(v), {
      message: AUTH_MESSAGES.DOMAIN_RESTRICTED,
    }),
  roleId: z.string().min(1, 'Select a role.'),
  departmentId: z.string().optional(),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

const STATUS_FILTERS: Array<'all' | AccountStatus> = [
  'all',
  'pending',
  'active',
  'suspended',
  'deactivated',
];

function TeamManagementContent() {
  const { profile: currentUser, roles: currentRoles } = useAuthStore();
  const isCurrentSuperAdmin = currentRoles.some((r) => r.slug === 'super_admin');

  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedRoleByUser, setSelectedRoleByUser] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [showInviteForm, setShowInviteForm] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { fullName: '', email: '', roleId: '', departmentId: '' },
  });

  const selectedInviteRole = watch('roleId');
  const selectedInviteDept = watch('departmentId');

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [profilesRes, rolesRes, userRolesRes, deptsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('roles').select('*').order('name'),
      supabase.from('user_roles').select('user_id, role_id'),
      supabase.from('departments').select('*').order('name'),
    ]);

    const roleList = (rolesRes.data ?? []) as Role[];
    const deptList = (deptsRes.data ?? []) as Department[];
    const userRoleRows = (userRolesRes.data ?? []) as Array<{
      user_id: string;
      role_id: string;
    }>;

    const roleMap = new Map(roleList.map((r) => [r.id, r]));
    const deptMap = new Map(deptList.map((d) => [d.id, d.name]));

    const enriched: TeamMemberRow[] = ((profilesRes.data ?? []) as UserProfile[]).map(
      (p) => {
        const assigned = userRoleRows
          .filter((ur) => ur.user_id === p.id)
          .map((ur) => roleMap.get(ur.role_id))
          .filter((r): r is Role => Boolean(r));
        return {
          ...p,
          department_name: p.department_id ? deptMap.get(p.department_id) ?? null : null,
          assignedRoles: assigned,
        };
      }
    );

    setMembers(enriched);
    setRoles(roleList);
    setDepartments(deptList);
    if (roleList.length > 0 && !selectedInviteRole) {
      const defaultStaff = roleList.find((r) => r.slug === 'staff') ?? roleList[0];
      setValue('roleId', defaultStaff.id);
    }
    setLoading(false);
  }, [selectedInviteRole, setValue]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const assignableRoles = useMemo(
    () => roles.filter((r) => isCurrentSuperAdmin || !r.is_protected),
    [roles, isCurrentSuperAdmin]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (
        roleFilter !== 'all' &&
        !m.assignedRoles.some((r) => r.id === roleFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.full_name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter, roleFilter]);

  const handleApprove = async (userId: string) => {
    if (!supabase) return;
    setFeedback(null);
    const fallbackRole =
      assignableRoles.find((r) => r.slug === 'staff')?.id ?? assignableRoles[0]?.id;
    const roleId = selectedRoleByUser[userId] || fallbackRole;
    if (!roleId) {
      setFeedback({ tone: 'err', text: 'Select a role before approving.' });
      return;
    }

    const { error } = await supabase.rpc('admin_approve_user', {
      target_user_id: userId,
      new_role_id: roleId,
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({ tone: 'ok', text: 'User approved and role assigned.' });
    loadData();
  };

  const handleStatusChange = async (userId: string, newStatus: AccountStatus) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.rpc('admin_update_user_status', {
      target_user_id: userId,
      new_status: newStatus,
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({ tone: 'ok', text: `Account status updated to ${newStatus}.` });
    loadData();
  };

  const handleRoleUpdate = async (userId: string, roleId: string) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.rpc('admin_assign_user_roles', {
      target_user_id: userId,
      role_ids: [roleId],
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({ tone: 'ok', text: 'User role updated and logged to audit trail.' });
    loadData();
  };

  const onInviteSubmit = async (values: InviteFormValues) => {
    if (!supabase || !currentUser) return;
    setFeedback(null);
    const { error } = await supabase.from('access_invitations').upsert(
      {
        email: values.email.trim().toLowerCase(),
        full_name: values.fullName.trim(),
        role_id: values.roleId,
        department_id: values.departmentId || null,
        status: 'pending',
        invited_by: currentUser.id,
      },
      { onConflict: 'email' }
    );
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({
      tone: 'ok',
      text: `Invitation registered for ${values.email}. When they sign in with Google or email, their account activates with the assigned role.`,
    });
    reset();
    setShowInviteForm(false);
  };

  if (loading) {
    return <LoadingState message="Loading HB+ Team Directory..." />;
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Team & Access Management</Text>
          <Text style={styles.subtitle}>
            Approve @{ALLOWED_EMAIL_DOMAIN} requests, invite members, assign RBAC roles,
            and manage account lifecycles.
          </Text>
        </View>
        <PermissionGate permission={PERMISSIONS.USERS_INVITE}>
          <Button
            title={showInviteForm ? 'Close Invite Form' : 'Invite Member'}
            variant="primary"
            size="sm"
            leftIcon={<UserPlus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowInviteForm((s) => !s)}
          />
        </PermissionGate>
      </View>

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

      {showInviteForm && (
        <Card variant="elevated" padding="xl" style={styles.inviteCard}>
          <Text style={styles.sectionTitle}>Invite @hbplus.fit Team Member</Text>
          <View style={styles.inviteGrid}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Full Name"
                  placeholder="e.g. Riya Sharma"
                  value={value}
                  onChangeText={onChange}
                  error={errors.fullName?.message}
                  containerStyle={{ flex: 1, minWidth: 220 }}
                />
              )}
            />
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Official Email"
                  placeholder={`name@${ALLOWED_EMAIL_DOMAIN}`}
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  containerStyle={{ flex: 1, minWidth: 220 }}
                />
              )}
            />
          </View>

          <Text style={styles.chipSectionLabel}>Assign Initial Role</Text>
          <View style={styles.chipRow}>
            {assignableRoles.map((role) => (
              <Pressable
                key={role.id}
                onPress={() => setValue('roleId', role.id)}
                style={[
                  styles.selectChip,
                  selectedInviteRole === role.id && styles.selectChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.selectChipText,
                    selectedInviteRole === role.id && styles.selectChipTextActive,
                  ]}
                >
                  {role.name}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.chipSectionLabel}>Department (Optional)</Text>
          <View style={styles.chipRow}>
            {departments.map((dept) => (
              <Pressable
                key={dept.id}
                onPress={() =>
                  setValue(
                    'departmentId',
                    selectedInviteDept === dept.id ? '' : dept.id
                  )
                }
                style={[
                  styles.selectChip,
                  selectedInviteDept === dept.id && styles.selectChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.selectChipText,
                    selectedInviteDept === dept.id && styles.selectChipTextActive,
                  ]}
                >
                  {dept.name}
                </Text>
              </Pressable>
            ))}
          </View>

          <Button
            title="Create Pre-Approved Invitation"
            variant="primary"
            loading={isSubmitting}
            onPress={() => handleSubmit(onInviteSubmit)()}
          />
        </Card>
      )}

      {/* Search & Filters */}
      <Card variant="elevated" padding="lg" style={styles.filterCard}>
        <Input
          placeholder="Search by employee name or @hbplus.fit email..."
          leftIcon={<Search size={16} color={colors.textMuted} />}
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.chipRow}>
          {STATUS_FILTERS.map((st) => (
            <Pressable
              key={st}
              onPress={() => setStatusFilter(st)}
              style={[
                styles.filterChip,
                statusFilter === st && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  statusFilter === st && styles.filterChipTextActive,
                ]}
              >
                {st === 'all' ? 'All Statuses' : st}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setRoleFilter('all')}
            style={[
              styles.filterChip,
              roleFilter === 'all' && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                roleFilter === 'all' && styles.filterChipTextActive,
              ]}
            >
              All Roles
            </Text>
          </Pressable>
          {roles.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => setRoleFilter(r.id)}
              style={[
                styles.filterChip,
                roleFilter === r.id && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  roleFilter === r.id && styles.filterChipTextActive,
                ]}
              >
                {r.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Member List */}
      {filteredMembers.length === 0 ? (
        <EmptyState
          title="No matching team members"
          description="Try clearing your filters or invite a new @hbplus.fit user."
        />
      ) : (
        <View style={styles.list}>
          {filteredMembers.map((member) => {
            const isTargetSuperAdmin = member.assignedRoles.some(
              (r) => r.slug === 'super_admin'
            );
            const canEditTarget =
              member.id !== currentUser?.id &&
              (!isTargetSuperAdmin || isCurrentSuperAdmin);

            return (
              <Card key={member.id} variant="elevated" padding="lg" style={styles.memberCard}>
                <View style={styles.memberTop}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName}>{member.full_name}</Text>
                      <Badge
                        label={member.status}
                        tone={
                          member.status === 'active'
                            ? 'success'
                            : member.status === 'pending'
                              ? 'warning'
                              : 'danger'
                        }
                      />
                    </View>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                    <Text style={styles.memberMeta}>
                      Department: {member.department_name ?? 'Unassigned'} • Joined{' '}
                      {member.created_at.slice(0, 10)}
                      {member.last_login_at
                        ? ` • Last login ${member.last_login_at.slice(0, 10)}`
                        : ''}
                    </Text>
                  </View>

                  <View style={styles.rolesCluster}>
                    {member.assignedRoles.length === 0 ? (
                      <Badge label="No Role Assigned" tone="neutral" />
                    ) : (
                      member.assignedRoles.map((r) => (
                        <RoleBadge key={r.id} slug={r.slug} name={r.name} />
                      ))
                    )}
                  </View>
                </View>

                {canEditTarget && (
                  <View style={styles.actionsBar}>
                    <PermissionGate permission={PERMISSIONS.USERS_UPDATE}>
                      <View style={styles.roleAssignRow}>
                        <Text style={styles.actionLabel}>Role:</Text>
                        {assignableRoles.map((r) => {
                          const currentId =
                            selectedRoleByUser[member.id] ??
                            member.assignedRoles[0]?.id;
                          const selected = currentId === r.id;
                          return (
                            <Pressable
                              key={r.id}
                              onPress={() => {
                                setSelectedRoleByUser((prev) => ({
                                  ...prev,
                                  [member.id]: r.id,
                                }));
                                if (member.status === 'active') {
                                  handleRoleUpdate(member.id, r.id);
                                }
                              }}
                              style={[
                                styles.miniChip,
                                selected && styles.miniChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.miniChipText,
                                  selected && styles.miniChipTextActive,
                                ]}
                              >
                                {r.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </PermissionGate>

                    <View style={styles.statusBtns}>
                      {member.status === 'pending' && (
                        <PermissionGate permission={PERMISSIONS.USERS_APPROVE}>
                          <Button
                            title="Approve & Activate"
                            variant="primary"
                            size="sm"
                            leftIcon={<Check size={14} color={colors.textOnPrimary} />}
                            onPress={() => handleApprove(member.id)}
                          />
                        </PermissionGate>
                      )}

                      {member.status === 'active' && (
                        <PermissionGate permission={PERMISSIONS.USERS_SUSPEND}>
                          <Button
                            title="Suspend"
                            variant="outline"
                            size="sm"
                            leftIcon={<ShieldAlert size={14} color={colors.warning} />}
                            onPress={() => handleStatusChange(member.id, 'suspended')}
                          />
                        </PermissionGate>
                      )}

                      {(member.status === 'suspended' ||
                        member.status === 'deactivated') && (
                        <PermissionGate permission={PERMISSIONS.USERS_UPDATE}>
                          <Button
                            title="Reactivate"
                            variant="secondary"
                            size="sm"
                            onPress={() => handleStatusChange(member.id, 'active')}
                          />
                        </PermissionGate>
                      )}

                      {member.status !== 'deactivated' && (
                        <PermissionGate permission={PERMISSIONS.USERS_SUSPEND}>
                          <Button
                            title="Deactivate"
                            variant="ghost"
                            size="sm"
                            leftIcon={<XCircle size={14} color={colors.danger} />}
                            onPress={() => handleStatusChange(member.id, 'deactivated')}
                          />
                        </PermissionGate>
                      )}
                    </View>
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

export default function TeamManagementScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.USERS_READ}>
      <TeamManagementContent />
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  container: { padding: spacing.xl, gap: spacing.lg, paddingBottom: spacing.section },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary },
  inviteCard: { gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  inviteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  chipSectionLabel: {
    ...typography.caption,
    fontFamily: fontFamilies.heading,
    color: colors.textHeading,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  selectChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  selectChipText: { ...typography.caption, color: colors.textSecondary },
  selectChipTextActive: { color: colors.textOnPrimary },
  filterCard: { gap: spacing.md },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
  },
  filterChipActive: { backgroundColor: colors.secondary },
  filterChipText: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  filterChipTextActive: {
    color: colors.textOnSecondary,
    fontFamily: fontFamilies.heading,
  },
  list: { gap: spacing.md },
  memberCard: { gap: spacing.md },
  memberTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  memberName: { ...typography.h3, color: colors.textPrimary },
  memberEmail: { ...typography.bodyMedium, color: colors.primary },
  memberMeta: { ...typography.caption, color: colors.textMuted },
  rolesCluster: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'flex-start' },
  actionsBar: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  roleAssignRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionLabel: { ...typography.caption, color: colors.textSecondary, marginRight: spacing.xs },
  miniChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  miniChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  miniChipText: { ...typography.caption, fontSize: 11, color: colors.textSecondary },
  miniChipTextActive: { color: colors.primary, fontFamily: fontFamilies.heading },
  statusBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});

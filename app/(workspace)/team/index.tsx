import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  Eye,
  KeyRound,
  Search,
  ShieldAlert,
  UserPlus,
  XCircle,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import {
  Badge,
  type BadgeTone,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingState,
} from '@/components/common';
import {
  ALLOWED_EMAIL_DOMAIN,
  AUTH_MESSAGES,
  type AccountStatus,
} from '@/constants/app';
import { PermissionGate, ProtectedRoute, RoleBadge } from '@/features/rbac/components';
import { hasPermission, PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import type { Department } from '@/types/database';
import type { Permission, Role, UserProfile } from '@/types/rbac';
import { isAllowedCompanyEmail } from '@/utils/domain';

interface TeamMemberRow extends UserProfile {
  assignedRoles: Role[];
  effectivePermIds: Set<string>;
  userOverrides: Map<string, boolean>;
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
  'pending_approval',
  'approved_profile_incomplete',
  'active',
  'pending_email_verification',
  'rejected',
  'suspended',
  'deactivated',
];

function statusTone(status: AccountStatus): BadgeTone {
  if (status === 'active') return 'success';
  if (status === 'approved_profile_incomplete') return 'cyan';
  if (status === 'pending_approval' || status === 'pending_email_verification') {
    return 'warning';
  }
  return 'danger';
}

function TeamManagementContent() {
  const { isMobile } = useResponsive();
  const { profile: currentUser, roles: currentRoles, permissions: currentPerms } =
    useAuthStore();
  const authUser = currentUser
    ? { profile: currentUser, roles: currentRoles, permissions: currentPerms }
    : null;
  const isCurrentSuperAdmin = currentRoles.some((r) => r.slug === 'super_admin');
  const canManagePerms = hasPermission(authUser, PERMISSIONS.PERMISSIONS_MANAGE);

  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedRoleByUser, setSelectedRoleByUser] = useState<Record<string, string>>(
    {}
  );
  const [expandedDetailsId, setExpandedDetailsId] = useState<string | null>(null);
  const [expandedPermsId, setExpandedPermsId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null
  );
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

    const [
      profilesRes,
      rolesRes,
      userRolesRes,
      deptsRes,
      permsRes,
      rolePermsRes,
      userPermsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('roles').select('*').order('name'),
      supabase.from('user_roles').select('user_id, role_id'),
      supabase.from('departments').select('*').order('name'),
      supabase.from('permissions').select('*').order('module').order('key'),
      supabase.from('role_permissions').select('role_id, permission_id'),
      supabase.from('user_permissions').select('user_id, permission_id, granted'),
    ]);

    const roleList = (rolesRes.data ?? []) as Role[];
    const deptList = (deptsRes.data ?? []) as Department[];
    const permList = (permsRes.data ?? []) as Permission[];
    const userRoleRows = (userRolesRes.data ?? []) as Array<{
      user_id: string;
      role_id: string;
    }>;
    const rpRows = (rolePermsRes.data ?? []) as Array<{
      role_id: string;
      permission_id: string;
    }>;
    const upRows = (userPermsRes.data ?? []) as Array<{
      user_id: string;
      permission_id: string;
      granted: boolean;
    }>;

    const roleMap = new Map(roleList.map((r) => [r.id, r]));
    const deptMap = new Map(deptList.map((d) => [d.id, d.name]));

    const enriched: TeamMemberRow[] = ((profilesRes.data ?? []) as UserProfile[]).map(
      (p) => {
        const assigned = userRoleRows
          .filter((ur) => ur.user_id === p.id)
          .map((ur) => roleMap.get(ur.role_id))
          .filter((r): r is Role => Boolean(r));

        const rolePermIds = new Set(
          rpRows
            .filter((rp) => assigned.some((r) => r.id === rp.role_id))
            .map((rp) => rp.permission_id)
        );

        const overrides = new Map<string, boolean>();
        upRows
          .filter((up) => up.user_id === p.id)
          .forEach((up) => {
            overrides.set(up.permission_id, up.granted);
            if (up.granted) rolePermIds.add(up.permission_id);
            else rolePermIds.delete(up.permission_id);
          });

        return {
          ...p,
          department_name: p.department_id ? deptMap.get(p.department_id) ?? null : null,
          assignedRoles: assigned,
          effectivePermIds: rolePermIds,
          userOverrides: overrides,
        };
      }
    );

    setMembers(enriched);
    setRoles(roleList);
    setAllPermissions(permList);
    setDepartments(deptList);
    if (roleList.length > 0 && !selectedInviteRole) {
      const defaultCoach = roleList.find((r) => r.slug === 'coach') ?? roleList[0];
      setValue('roleId', defaultCoach.id);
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

  const pendingQueueCount = useMemo(
    () => members.filter((m) => m.status === 'pending_approval').length,
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (roleFilter !== 'all' && !m.assignedRoles.some((r) => r.id === roleFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        m.full_name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter, roleFilter]);

  const handleApprove = async (member: TeamMemberRow) => {
    if (!supabase) return;
    setFeedback(null);
    const requestedRole = member.requested_role_slug
      ? assignableRoles.find((r) => r.slug === member.requested_role_slug)?.id
      : undefined;
    const roleId =
      selectedRoleByUser[member.id] ??
      member.assignedRoles[0]?.id ??
      requestedRole ??
      assignableRoles[0]?.id;

    if (!roleId) {
      setFeedback({ tone: 'err', text: 'Select a role before approving.' });
      return;
    }

    const { error } = await supabase.rpc('admin_approve_user', {
      target_user_id: member.id,
      new_role_id: roleId,
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({
      tone: 'ok',
      text: `Approved ${member.full_name}. Read-only mode stays active until their profile reaches 100%.`,
    });
    loadData();
  };

  const handleReject = async (member: TeamMemberRow) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.rpc('admin_reject_user', {
      target_user_id: member.id,
      reason: 'Rejected by HB+ administrator',
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
    setFeedback({ tone: 'ok', text: `Rejected access for ${member.email}.` });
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
    setFeedback({ tone: 'ok', text: 'User role updated and recorded in audit logs.' });
    loadData();
  };

  const handleToggleUserPerm = async (
    member: TeamMemberRow,
    permId: string
  ) => {
    if (!supabase) return;
    setFeedback(null);
    const currentlyEffective = member.effectivePermIds.has(permId);
    const { error } = await supabase.rpc('admin_toggle_user_permission', {
      target_user_id: member.id,
      target_permission_id: permId,
      grant_flag: !currentlyEffective,
    });
    if (error) {
      setFeedback({ tone: 'err', text: error.message });
      return;
    }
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
      text: `Pre-approved invitation saved for ${values.email}. They will still complete their 100% profile upon login.`,
    });
    reset();
    setShowInviteForm(false);
  };

  if (loading) {
    return <LoadingState message="Loading HB+ Team & Approvals..." />;
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Team & Access Management</Text>
            {pendingQueueCount > 0 && (
              <Badge label={`${pendingQueueCount} Pending Approval`} tone="warning" />
            )}
          </View>
          <Text style={styles.subtitle}>
            Approve @{ALLOWED_EMAIL_DOMAIN} sign-ups, inspect profile completion, and
            configure per-user permissions.
          </Text>
        </View>
        <PermissionGate permission={PERMISSIONS.USERS_INVITE} mode="write">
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
                  containerStyle={
                    isMobile ? styles.fullBasis : { flex: 1, minWidth: 220 }
                  }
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
                  containerStyle={
                    isMobile ? styles.fullBasis : { flex: 1, minWidth: 220 }
                  }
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
                {st === 'all' ? 'All Statuses' : st.replace(/_/g, ' ')}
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

            const detailsOpen = expandedDetailsId === member.id;
            const permsOpen = expandedPermsId === member.id;

            return (
              <Card key={member.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.memberCard}>
                <View style={styles.memberTop}>
                  <View style={isMobile ? styles.fullBasis : styles.memberInfoCol}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName}>{member.full_name}</Text>
                      <Badge
                        label={member.status.replace(/_/g, ' ')}
                        tone={statusTone(member.status)}
                      />
                      <Badge
                        label={member.email_verified ? 'Email Verified' : 'Unverified'}
                        tone={member.email_verified ? 'cyan' : 'warning'}
                      />
                      <Badge
                        label={`Profile ${member.profile_completion_pct ?? 0}%`}
                        tone={member.is_profile_complete ? 'success' : 'neutral'}
                      />
                    </View>
                    <Text style={styles.memberEmail}>{member.email}</Text>
                    <Text style={styles.memberMeta}>
                      Requested Role: {member.requested_role_slug ?? '—'} • Registered{' '}
                      {member.created_at.slice(0, 10)} • Effective Permissions:{' '}
                      {member.effectivePermIds.size}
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

                <View style={styles.utilityRow}>
                  <Button
                    title={detailsOpen ? 'Hide Details' : 'View Details'}
                    variant="ghost"
                    size="sm"
                    leftIcon={<Eye size={14} color={colors.primary} />}
                    onPress={() =>
                      setExpandedDetailsId(detailsOpen ? null : member.id)
                    }
                  />
                  {canManagePerms && canEditTarget && (
                    <Button
                      title={
                        permsOpen
                          ? 'Hide Effective Permissions'
                          : `Effective Permissions (${member.effectivePermIds.size})`
                      }
                      variant="ghost"
                      size="sm"
                      leftIcon={<KeyRound size={14} color={colors.primary} />}
                      onPress={() => setExpandedPermsId(permsOpen ? null : member.id)}
                    />
                  )}
                </View>

                {detailsOpen && (
                  <View style={styles.detailsPanel}>
                    <Text style={styles.detailLine}>
                      Phone: {member.phone ?? 'Not provided'} • Location:{' '}
                      {[member.city, member.state, member.country]
                        .filter(Boolean)
                        .join(', ') || 'Not completed'}
                    </Text>
                    <Text style={styles.detailLine}>
                      Title: {member.professional_title ?? '—'} • Qualifications:{' '}
                      {member.qualifications ?? '—'}
                    </Text>
                    <Text style={styles.detailLine}>
                      Approved At:{' '}
                      {member.approved_at
                        ? member.approved_at.slice(0, 16).replace('T', ' ')
                        : 'Pending Admin Approval'}
                    </Text>
                  </View>
                )}

                {permsOpen && canManagePerms && canEditTarget && (
                  <View style={styles.permsPanel}>
                    <Text style={styles.actionLabel}>
                      Per-User Permission Overrides (tap to grant or revoke for{' '}
                      {member.full_name}):
                    </Text>
                    <View style={styles.chipRow}>
                      {allPermissions.map((perm) => {
                        const enabled = member.effectivePermIds.has(perm.id);
                        const hasOverride = member.userOverrides.has(perm.id);
                        return (
                          <Pressable
                            key={perm.id}
                            onPress={() => handleToggleUserPerm(member, perm.id)}
                            style={[
                              styles.miniChip,
                              enabled && styles.miniChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniChipText,
                                enabled && styles.miniChipTextActive,
                              ]}
                            >
                              {enabled ? '✓ ' : '✕ '}
                              {perm.key}
                              {hasOverride ? ' *' : ''}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}

                {canEditTarget && (
                  <View style={styles.actionsBar}>
                    <PermissionGate permission={PERMISSIONS.USERS_UPDATE} mode="write">
                      <View style={styles.roleAssignRow}>
                        <Text style={styles.actionLabel}>Assign Role:</Text>
                        {assignableRoles.map((r) => {
                          const currentId =
                            selectedRoleByUser[member.id] ??
                            member.assignedRoles[0]?.id ??
                            assignableRoles.find(
                              (ar) => ar.slug === member.requested_role_slug
                            )?.id;
                          const selected = currentId === r.id;
                          return (
                            <Pressable
                              key={r.id}
                              onPress={() => {
                                setSelectedRoleByUser((prev) => ({
                                  ...prev,
                                  [member.id]: r.id,
                                }));
                                if (member.status !== 'pending_approval') {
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
                      {member.status === 'pending_approval' && (
                        <PermissionGate
                          permission={PERMISSIONS.USERS_APPROVE}
                          mode="write"
                        >
                          <Button
                            title="Approve Account"
                            variant="primary"
                            size="sm"
                            leftIcon={<Check size={14} color={colors.textOnPrimary} />}
                            onPress={() => handleApprove(member)}
                          />
                          <Button
                            title="Reject"
                            variant="outline"
                            size="sm"
                            leftIcon={<XCircle size={14} color={colors.danger} />}
                            onPress={() => handleReject(member)}
                          />
                        </PermissionGate>
                      )}

                      {(member.status === 'active' ||
                        member.status === 'approved_profile_incomplete') && (
                        <PermissionGate
                          permission={PERMISSIONS.USERS_SUSPEND}
                          mode="write"
                        >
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
                        member.status === 'deactivated' ||
                        member.status === 'rejected') && (
                        <PermissionGate
                          permission={PERMISSIONS.USERS_UPDATE}
                          mode="write"
                        >
                          <Button
                            title="Reactivate"
                            variant="secondary"
                            size="sm"
                            onPress={() => handleStatusChange(member.id, 'active')}
                          />
                        </PermissionGate>
                      )}

                      {member.status !== 'deactivated' && (
                        <PermissionGate
                          permission={PERMISSIONS.USERS_SUSPEND}
                          mode="write"
                        >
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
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
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  selectChipText: { ...typography.caption, color: colors.textSecondary },
  selectChipTextActive: { color: colors.textOnPrimary },
  filterCard: { gap: spacing.md },
  filterChip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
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
  memberCard: { gap: spacing.sm },
  memberTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  memberInfoCol: { flex: 1, minWidth: 220, gap: 4 },
  fullBasis: { width: '100%', gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  memberName: { ...typography.h3, color: colors.textPrimary },
  memberEmail: { ...typography.bodyMedium, color: colors.primary },
  memberMeta: { ...typography.caption, color: colors.textMuted },
  rolesCluster: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  utilityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  detailsPanel: {
    backgroundColor: colors.surfaceSoft,
    padding: spacing.md,
    borderRadius: radii.md,
    gap: 4,
  },
  detailLine: { ...typography.caption, color: colors.textSecondary },
  permsPanel: {
    backgroundColor: colors.surfaceSoft,
    padding: spacing.md,
    borderRadius: radii.md,
    gap: spacing.sm,
  },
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
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  miniChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  miniChipText: { ...typography.caption, fontSize: 11, color: colors.textSecondary },
  miniChipTextActive: { color: colors.primary, fontFamily: fontFamilies.heading },
  statusBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});

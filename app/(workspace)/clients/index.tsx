import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Search, UserCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';
import type { ClientRecord } from '@/types/database';

const clientSchema = z.object({
  fullName: z.string().trim().min(2, 'Client full name is required.'),
  email: z.string().trim().email('Valid email required.').optional().or(z.literal('')),
  contactNumber: z.string().trim().optional(),
  wellnessCategory: z.string().trim().min(2, 'Category is required.'),
  notes: z.string().trim().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface AssignmentInfo {
  client_id: string;
  coach_profile_id: string | null;
  nutritionist_profile_id: string | null;
}

interface SpecialistOption {
  profile_id: string;
  full_name: string;
}

function ClientsContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [assignments, setAssignments] = useState<Map<string, AssignmentInfo>>(new Map());
  const [coaches, setCoaches] = useState<SpecialistOption[]>([]);
  const [nutritionists, setNutritionists] = useState<SpecialistOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [assigningClientId, setAssigningClientId] = useState<string | null>(null);
  const [selectedCoachId, setSelectedCoachId] = useState<string>('');
  const [selectedNutriId, setSelectedNutriId] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      fullName: '',
      email: '',
      contactNumber: '',
      wellnessCategory: 'Fitness & Mobility',
      notes: '',
    },
  });

  const loadClients = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [clientsRes, assignRes, coachesRes, nutrisRes] = await Promise.all([
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase.from('client_assignments').select('client_id, coach_profile_id, nutritionist_profile_id'),
      supabase.from('coaches').select('profile_id, profiles(full_name)'),
      supabase.from('nutritionists').select('profile_id, profiles(full_name)'),
    ]);

    const aMap = new Map<string, AssignmentInfo>();
    ((assignRes.data ?? []) as AssignmentInfo[]).forEach((row) =>
      aMap.set(row.client_id, row)
    );

    setClients((clientsRes.data ?? []) as ClientRecord[]);
    setAssignments(aMap);
    setCoaches(
      ((coachesRes.data ?? []) as Array<{ profile_id: string; profiles?: { full_name?: string } | null }>).map(
        (c) => ({ profile_id: c.profile_id, full_name: c.profiles?.full_name ?? 'Coach' })
      )
    );
    setNutritionists(
      ((nutrisRes.data ?? []) as Array<{ profile_id: string; profiles?: { full_name?: string } | null }>).map(
        (n) => ({
          profile_id: n.profile_id,
          full_name: n.profiles?.full_name ?? 'Nutritionist',
        })
      )
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.client_code.toLowerCase().includes(q) ||
        c.wellness_category.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const onCreateClient = async (values: ClientFormValues) => {
    if (!supabase || !profile) return;
    setFeedback(null);
    const code = `CL-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from('clients').insert({
      client_code: code,
      full_name: values.fullName.trim(),
      email: values.email?.trim() || null,
      contact_number: values.contactNumber?.trim() || null,
      wellness_category: values.wellnessCategory.trim(),
      notes: values.notes?.trim() || null,
      created_by: profile.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    reset();
    setShowAdd(false);
    loadClients();
  };

  const handleSaveAssignment = async () => {
    if (!supabase || !profile || !assigningClientId) return;
    setFeedback(null);
    const { error } = await supabase.from('client_assignments').upsert(
      {
        client_id: assigningClientId,
        coach_profile_id: selectedCoachId || null,
        nutritionist_profile_id: selectedNutriId || null,
        assigned_by: profile.id,
        is_active: true,
      },
      { onConflict: 'client_id' }
    );
    if (error) {
      setFeedback(error.message);
      return;
    }
    setAssigningClientId(null);
    loadClients();
  };

  if (loading) {
    return <LoadingState message="Loading HB+ Client Directory..." />;
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Client Management</Text>
          <Text style={styles.subtitle}>
            Wellness clients visible according to your role and RLS assignments.
          </Text>
        </View>
        <PermissionGate permission={PERMISSIONS.CLIENTS_CREATE} mode="write">
          <Button
            title={showAdd ? 'Cancel' : 'Add Client'}
            variant="primary"
            size="sm"
            leftIcon={<Plus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowAdd((s) => !s)}
          />
        </PermissionGate>
      </View>

      {feedback && (
        <Card variant="blush" padding="md">
          <Text style={{ ...typography.bodyMedium, color: colors.danger }}>
            {feedback}
          </Text>
        </Card>
      )}

      {showAdd && (
        <Card variant="elevated" padding="xl" style={styles.formCard}>
          <Text style={styles.sectionTitle}>New Client Profile</Text>
          <View style={styles.rowWrap}>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Full Name"
                  placeholder="Client full name"
                  value={value}
                  onChangeText={onChange}
                  error={errors.fullName?.message}
                  containerStyle={{
                    flex: 1,
                    minWidth: isMobile ? 0 : 200,
                    flexBasis: isMobile ? '100%' : undefined,
                  }}
                />
              )}
            />
            <Controller
              control={control}
              name="wellnessCategory"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Wellness Category"
                  placeholder="Fitness / Nutrition / Rehab"
                  value={value}
                  onChangeText={onChange}
                  error={errors.wellnessCategory?.message}
                  containerStyle={{
                    flex: 1,
                    minWidth: isMobile ? 0 : 200,
                    flexBasis: isMobile ? '100%' : undefined,
                  }}
                />
              )}
            />
          </View>
          <View style={styles.rowWrap}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Email"
                  placeholder="client@example.com"
                  autoCapitalize="none"
                  value={value ?? ''}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  containerStyle={{
                    flex: 1,
                    minWidth: isMobile ? 0 : 200,
                    flexBasis: isMobile ? '100%' : undefined,
                  }}
                />
              )}
            />
            <Controller
              control={control}
              name="contactNumber"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Contact Number"
                  placeholder="+91-..."
                  value={value ?? ''}
                  onChangeText={onChange}
                  containerStyle={{
                    flex: 1,
                    minWidth: isMobile ? 0 : 200,
                    flexBasis: isMobile ? '100%' : undefined,
                  }}
                />
              )}
            />
          </View>
          <Controller
            control={control}
            name="notes"
            render={({ field: { onChange, value } }) => (
              <Input
                label="Wellness Goals / Notes"
                placeholder="Goals and intake summary..."
                value={value ?? ''}
                onChangeText={onChange}
              />
            )}
          />
          <Button
            title="Create Client Record"
            variant="primary"
            loading={isSubmitting}
            onPress={() => handleSubmit(onCreateClient)()}
          />
        </Card>
      )}

      <Card variant="elevated" padding="md">
        <Input
          placeholder="Search clients by name, code, or wellness track..."
          leftIcon={<Search size={16} color={colors.textMuted} />}
          value={search}
          onChangeText={setSearch}
        />
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No clients found"
          description="No client records match your search or current assignment scope."
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((client) => {
            const assign = assignments.get(client.id);
            const coachName = coaches.find(
              (c) => c.profile_id === assign?.coach_profile_id
            )?.full_name;
            const nutriName = nutritionists.find(
              (n) => n.profile_id === assign?.nutritionist_profile_id
            )?.full_name;

            return (
              <Card key={client.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={[styles.itemInfo, isMobile && styles.fullMobile]}>
                    <View style={styles.nameRow}>
                      <Text style={styles.clientName}>{client.full_name}</Text>
                      <Badge label={client.client_code} tone="cyan" />
                      <Badge
                        label={client.status}
                        tone={client.status === 'active' ? 'success' : 'warning'}
                      />
                    </View>
                    <Text style={styles.meta}>
                      {client.wellness_category} • {client.email ?? 'No email'} •{' '}
                      {client.contact_number ?? 'No phone'}
                    </Text>
                    {client.notes && <Text style={styles.notes}>{client.notes}</Text>}
                    <Text style={styles.assignMeta}>
                      Coach: {coachName ?? 'Unassigned'} • Nutritionist:{' '}
                      {nutriName ?? 'Unassigned'}
                    </Text>
                  </View>

                  <PermissionGate permission={PERMISSIONS.CLIENTS_UPDATE} mode="write">
                    <Button
                      title="Assign Specialists"
                      variant="outline"
                      size="sm"
                      leftIcon={<UserCheck size={14} color={colors.primary} />}
                      onPress={() => {
                        setAssigningClientId(
                          assigningClientId === client.id ? null : client.id
                        );
                        setSelectedCoachId(assign?.coach_profile_id ?? '');
                        setSelectedNutriId(assign?.nutritionist_profile_id ?? '');
                      }}
                    />
                  </PermissionGate>
                </View>

                {assigningClientId === client.id && (
                  <View style={styles.assignDrawer}>
                    <Text style={styles.assignLabel}>Assign Coach:</Text>
                    <View style={styles.chipRow}>
                      <Pressable
                        onPress={() => setSelectedCoachId('')}
                        style={[
                          styles.chip,
                          selectedCoachId === '' && styles.chipActive,
                        ]}
                      >
                        <Text style={styles.chipText}>None</Text>
                      </Pressable>
                      {coaches.map((c) => (
                        <Pressable
                          key={c.profile_id}
                          onPress={() => setSelectedCoachId(c.profile_id)}
                          style={[
                            styles.chip,
                            selectedCoachId === c.profile_id && styles.chipActive,
                          ]}
                        >
                          <Text style={styles.chipText}>{c.full_name}</Text>
                        </Pressable>
                      ))}
                    </View>

                    <Text style={styles.assignLabel}>Assign Nutritionist:</Text>
                    <View style={styles.chipRow}>
                      <Pressable
                        onPress={() => setSelectedNutriId('')}
                        style={[
                          styles.chip,
                          selectedNutriId === '' && styles.chipActive,
                        ]}
                      >
                        <Text style={styles.chipText}>None</Text>
                      </Pressable>
                      {nutritionists.map((n) => (
                        <Pressable
                          key={n.profile_id}
                          onPress={() => setSelectedNutriId(n.profile_id)}
                          style={[
                            styles.chip,
                            selectedNutriId === n.profile_id && styles.chipActive,
                          ]}
                        >
                          <Text style={styles.chipText}>{n.full_name}</Text>
                        </Pressable>
                      ))}
                    </View>

                    <Button
                      title="Save Assignments"
                      variant="primary"
                      size="sm"
                      onPress={handleSaveAssignment}
                    />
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

export default function ClientsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.CLIENTS_READ}>
      <ClientsContent />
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
  subtitle: { ...typography.body, color: colors.textSecondary },
  formCard: { gap: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.md },
  itemTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  itemInfo: { flex: 1, minWidth: 220, gap: 3 },
  fullMobile: { minWidth: 0, flexBasis: '100%' },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  clientName: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
  assignMeta: { ...typography.caption, color: colors.primary },
  assignDrawer: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  assignLabel: { ...typography.caption, fontFamily: fontFamilies.heading, color: colors.textHeading },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary },
});

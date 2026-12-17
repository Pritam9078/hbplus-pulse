import { Plus } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';

interface ProgressRow {
  id: string;
  recorded_date: string;
  milestone: string;
  workout_completed: boolean;
  observations: string | null;
  clients?: { full_name: string } | null;
}

function FitnessProgressContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [records, setRecords] = useState<ProgressRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [clientId, setClientId] = useState('');
  const [milestone, setMilestone] = useState('');
  const [observations, setObservations] = useState('');

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [recRes, cliRes] = await Promise.all([
      supabase.from('fitness_progress').select('*, clients(full_name)').order('recorded_date', { ascending: false }),
      supabase.from('clients').select('id, full_name').eq('status', 'active'),
    ]);
    setRecords((recRes.data ?? []) as ProgressRow[]);
    const cList = (cliRes.data ?? []) as Array<{ id: string; full_name: string }>;
    setClients(cList);
    if (cList[0] && !clientId) setClientId(cList[0].id);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!supabase || !profile || !clientId || !milestone.trim()) return;
    await supabase.from('fitness_progress').insert({
      client_id: clientId,
      coach_profile_id: profile.id,
      milestone: milestone.trim(),
      workout_completed: true,
      observations: observations.trim() || null,
    });
    setMilestone('');
    setObservations('');
    setShowAdd(false);
    load();
  };

  if (loading) return <LoadingState message="Loading Fitness Progress..." />;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Fitness Progress</Text>
          <Text style={styles.subtitle}>Workout milestones and coaching observations for assigned clients.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.FITNESS_PROGRESS_MANAGE} mode="write">
          <Button
            title={showAdd ? 'Cancel' : 'Log Progress'}
            size="sm"
            leftIcon={<Plus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowAdd((s) => !s)}
          />
        </PermissionGate>
      </View>

      {showAdd && (
        <Card variant="elevated" padding="xl" style={styles.formCard}>
          <View style={styles.chipRow}>
            {clients.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setClientId(c.id)}
                style={[styles.chip, clientId === c.id && styles.chipActive]}
              >
                <Text style={styles.chipText}>{c.full_name}</Text>
              </Pressable>
            ))}
          </View>
          <Input label="Milestone" placeholder="e.g. Week 4 Mobility Benchmark" value={milestone} onChangeText={setMilestone} />
          <Input label="Observations" placeholder="Form & endurance notes" value={observations} onChangeText={setObservations} />
          <Button title="Save Fitness Log" onPress={handleAdd} />
        </Card>
      )}

      {records.length === 0 ? (
        <EmptyState
          title="No fitness logs yet"
          description="Record assigned client milestones and completed workouts here."
        />
      ) : (
        <View style={styles.list}>
          {records.map((r) => (
            <Card key={r.id} variant="elevated" padding="lg" style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{r.clients?.full_name ?? 'Client'} — {r.milestone}</Text>
                <Badge label={r.workout_completed ? 'Completed' : 'Logged'} tone="success" />
              </View>
              <Text style={styles.meta}>Recorded {r.recorded_date}</Text>
              {r.observations && <Text style={styles.notes}>{r.observations}</Text>}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function FitnessScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.FITNESS_PROGRESS_READ}>
      <FitnessProgressContent />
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
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary },
  formCard: { gap: spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.borderSubtle },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
});

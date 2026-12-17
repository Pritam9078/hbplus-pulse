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

interface PlanRow {
  id: string;
  title: string;
  daily_calories: number | null;
  macros_summary: string | null;
  milestones: string | null;
  status: string;
  clients?: { full_name: string } | null;
}

function NutritionPlansContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [calories, setCalories] = useState('2100');
  const [macros, setMacros] = useState('40% Carbs • 30% Protein • 30% Fats');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [planRes, cliRes] = await Promise.all([
      supabase.from('nutrition_plans').select('*, clients(full_name)').order('created_at', { ascending: false }),
      supabase.from('clients').select('id, full_name').eq('status', 'active'),
    ]);
    if (planRes.error) setFeedback(planRes.error.message);
    setPlans((planRes.data ?? []) as PlanRow[]);
    const cList = (cliRes.data ?? []) as Array<{ id: string; full_name: string }>;
    setClients(cList);
    if (cList[0] && !clientId) setClientId(cList[0].id);
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!supabase || !profile) return;
    if (!clientId || !title.trim()) {
      setFeedback('Select a client and enter a nutrition plan title.');
      return;
    }
    setFeedback(null);
    const { error } = await supabase.from('nutrition_plans').insert({
      client_id: clientId,
      nutritionist_profile_id: profile.id,
      title: title.trim(),
      daily_calories: Number.parseInt(calories, 10) || 2000,
      macros_summary: macros.trim() || null,
      status: 'active',
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setTitle('');
    setShowAdd(false);
    load();
  };

  if (loading) return <LoadingState message="Loading Nutrition Plans..." />;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Nutrition Plans</Text>
          <Text style={styles.subtitle}>Manage client meal protocols, macros, and consultations.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.NUTRITION_PLANS_MANAGE} mode="write">
          <Button
            title={showAdd ? 'Cancel' : 'Create Plan'}
            size="sm"
            leftIcon={<Plus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowAdd((s) => !s)}
          />
        </PermissionGate>
      </View>

      {feedback && (
        <Card variant="blush" padding="md">
          <Text style={{ ...typography.bodyMedium, color: colors.danger }}>{feedback}</Text>
        </Card>
      )}

      {showAdd && (
        <Card variant="elevated" padding={isMobile ? 'lg' : 'xl'} style={styles.formCard}>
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
          <Input label="Plan Title" placeholder="e.g. Gut Reset Phase 1" value={title} onChangeText={setTitle} />
          <Input label="Daily Calories" value={calories} onChangeText={setCalories} keyboardType="numeric" />
          <Input label="Macros Summary" value={macros} onChangeText={setMacros} />
          <Button title="Save Nutrition Plan" onPress={handleCreate} />
        </Card>
      )}

      {plans.length === 0 ? (
        <EmptyState
          title="No nutrition plans yet"
          description="Assigned nutritionists can create and update client nutrition plans here."
        />
      ) : (
        <View style={styles.list}>
          {plans.map((p) => (
            <Card key={p.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{p.title}</Text>
                <Badge label={p.status} tone="blush" />
              </View>
              <Text style={styles.meta}>
                Client: {p.clients?.full_name ?? 'Assigned'} • {p.daily_calories ?? 0} kcal
              </Text>
              {p.macros_summary && <Text style={styles.notes}>{p.macros_summary}</Text>}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function NutritionScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.NUTRITION_PLANS_READ}>
      <NutritionPlansContent />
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
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.borderSubtle },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
});

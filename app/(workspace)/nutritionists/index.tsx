import { Plus } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { colors, radii, spacing, typography } from '@/theme';

interface NutriRow {
  id: string;
  profile_id: string;
  specialist_code: string;
  specialization: string;
  availability: string;
  status: string;
  profiles?: { full_name: string; email: string } | null;
}

function NutritionistsContent() {
  const { isMobile } = useResponsive();
  const [items, setItems] = useState<NutriRow[]>([]);
  const [candidates, setCandidates] = useState<Array<{ id: string; full_name: string; email: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [specialization, setSpecialization] = useState('Clinical & Gut Health Nutrition');
  const [availability, setAvailability] = useState('Mon-Fri 09:00-18:00');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [res, profRes] = await Promise.all([
      supabase.from('nutritionists').select('*, profiles(full_name, email)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name, email').eq('status', 'active'),
    ]);
    setItems((res.data ?? []) as NutriRow[]);
    setCandidates((profRes.data ?? []) as Array<{ id: string; full_name: string; email: string }>);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!supabase || !selectedProfileId) return;
    setFeedback(null);
    const { error } = await supabase.from('nutritionists').insert({
      profile_id: selectedProfileId,
      specialist_code: `NT-${Math.floor(100 + Math.random() * 900)}`,
      specialization,
      availability,
      status: 'active',
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setShowAdd(false);
    load();
  };

  if (loading) return <LoadingState message="Loading Nutritionist Directory..." />;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Nutritionist Management</Text>
          <Text style={styles.subtitle}>Manage nutrition specialists, consultations, and capacity.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.NUTRITIONISTS_MANAGE} mode="write">
          <Button
            title={showAdd ? 'Cancel' : 'Add Nutritionist'}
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
          <Text style={styles.sectionTitle}>Register Nutritionist Profile</Text>
          <View style={styles.chipRow}>
            {candidates.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setSelectedProfileId(c.id)}
                style={[styles.chip, selectedProfileId === c.id && styles.chipActive]}
              >
                <Text style={styles.chipText}>{c.full_name}</Text>
              </Pressable>
            ))}
          </View>
          <Input label="Specialization" value={specialization} onChangeText={setSpecialization} />
          <Input label="Availability" value={availability} onChangeText={setAvailability} />
          <Button title="Save Nutritionist" onPress={handleCreate} />
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="No nutritionists registered"
          description="Approved @hbplus.fit team members can be registered as nutritionists here."
        />
      ) : (
        <View style={styles.list}>
          {items.map((n) => (
            <Card key={n.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{n.profiles?.full_name ?? 'Nutritionist'}</Text>
                <View style={styles.rowGap}>
                  <Badge label={n.specialist_code} tone="blush" />
                  <Badge label={n.status} tone={n.status === 'active' ? 'success' : 'warning'} />
                </View>
              </View>
              <Text style={styles.meta}>{n.profiles?.email}</Text>
              <Text style={styles.meta}>
                {n.specialization} • {n.availability}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function NutritionistsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.NUTRITIONISTS_READ}>
      <NutritionistsContent />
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
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  name: { ...typography.h3, color: colors.textPrimary, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.textSecondary },
});

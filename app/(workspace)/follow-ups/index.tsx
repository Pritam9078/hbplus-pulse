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

interface FollowUpRow {
  id: string;
  due_date: string;
  status: string;
  notes: string | null;
  clients?: { full_name: string } | null;
}

function FollowUpsContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [items, setItems] = useState<FollowUpRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [clientId, setClientId] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [fuRes, cliRes] = await Promise.all([
      supabase.from('follow_ups').select('*, clients(full_name)').order('due_date', { ascending: true }),
      supabase.from('clients').select('id, full_name').eq('status', 'active'),
    ]);
    if (fuRes.error) setFeedback(fuRes.error.message);
    setItems((fuRes.data ?? []) as FollowUpRow[]);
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
    if (!clientId) {
      setFeedback('Please select an active client first.');
      return;
    }
    setFeedback(null);
    const { error } = await supabase.from('follow_ups').insert({
      client_id: clientId,
      assigned_to: profile.id,
      due_date: dueDate,
      status: 'pending',
      notes: notes.trim() || null,
      created_by: profile.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setNotes('');
    setShowAdd(false);
    load();
  };

  const handleComplete = async (id: string) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.from('follow_ups').update({ status: 'completed' }).eq('id', id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  };

  if (loading) return <LoadingState message="Loading Client Follow-ups..." />;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Client Follow-ups</Text>
          <Text style={styles.subtitle}>Track pending check-ins and post-session follow-ups.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.FOLLOW_UPS_MANAGE} mode="write">
          <Button
            title={showAdd ? 'Cancel' : 'New Follow-up'}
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
          <Input label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} />
          <Input label="Notes" placeholder="Check recovery progress..." value={notes} onChangeText={setNotes} />
          <Button title="Save Follow-up" onPress={handleCreate} />
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="No follow-ups scheduled"
          description="Follow-ups assigned to you or your clients will appear here."
        />
      ) : (
        <View style={styles.list}>
          {items.map((f) => (
            <Card key={f.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, minWidth: 160 }}>
                  <Text style={styles.name}>{f.clients?.full_name ?? 'Client'}</Text>
                  <Text style={styles.meta}>Due {f.due_date}</Text>
                </View>
                <Badge
                  label={f.status}
                  tone={f.status === 'completed' ? 'success' : 'warning'}
                />
              </View>
              {f.notes && <Text style={styles.notes}>{f.notes}</Text>}
              {f.status === 'pending' && (
                <PermissionGate permission={PERMISSIONS.FOLLOW_UPS_MANAGE} mode="write">
                  <Button
                    title="Mark Completed"
                    size="sm"
                    variant="secondary"
                    onPress={() => handleComplete(f.id)}
                  />
                </PermissionGate>
              )}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function FollowUpsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.FOLLOW_UPS_READ}>
      <FollowUpsContent />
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
  itemCard: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
});

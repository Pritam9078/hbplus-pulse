import { Plus } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import type { TaskPriority, TaskStatus } from '@/constants/app';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';
import type { OperationalTask } from '@/types/database';

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

function TasksContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [tasks, setTasks] = useState<OperationalTask[]>([]);
  const [team, setTeam] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [taskRes, teamRes] = await Promise.all([
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('status', 'active'),
    ]);
    if (taskRes.error) setFeedback(taskRes.error.message);
    setTasks((taskRes.data ?? []) as OperationalTask[]);
    setTeam((teamRes.data ?? []) as Array<{ id: string; full_name: string }>);
    if (profile && !assignedTo) setAssignedTo(profile.id);
    setLoading(false);
  }, [profile, assignedTo]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!supabase || !profile) return;
    if (!title.trim()) {
      setFeedback('Task title is required.');
      return;
    }
    setFeedback(null);
    const { error } = await supabase.from('tasks').insert({
      task_code: `TSK-${Math.floor(1000 + Math.random() * 9000)}`,
      title: title.trim(),
      description: description.trim() || null,
      assigned_to: assignedTo || profile.id,
      priority,
      status: 'pending',
      due_date: dueDate || null,
      created_by: profile.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setTitle('');
    setDescription('');
    setShowCreate(false);
    load();
  };

  const handleUpdateStatus = async (id: string, status: TaskStatus) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase.from('tasks').update({ status }).eq('id', id);
    if (error) {
      setFeedback(error.message);
      return;
    }
    load();
  };

  if (loading) return <LoadingState message="Loading Operational Tasks..." />;

  const visibleTasks =
    filter === 'all' ? tasks : tasks.filter((t) => t.status === filter);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Task Management</Text>
          <Text style={styles.subtitle}>Track assignments, priorities, and completion across HB+.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.TASKS_CREATE} mode="write">
          <Button
            title={showCreate ? 'Cancel' : 'Create Task'}
            size="sm"
            leftIcon={<Plus size={15} color={colors.textOnPrimary} />}
            onPress={() => setShowCreate((s) => !s)}
          />
        </PermissionGate>
      </View>

      {feedback && (
        <Card variant="blush" padding="md">
          <Text style={{ ...typography.bodyMedium, color: colors.danger }}>{feedback}</Text>
        </Card>
      )}

      {showCreate && (
        <Card variant="elevated" padding="xl" style={styles.formCard}>
          <Input label="Task Title" placeholder="Follow up on intake assessment" value={title} onChangeText={setTitle} />
          <Input label="Description" placeholder="Action details..." value={description} onChangeText={setDescription} />
          <Input label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} />

          <Text style={styles.label}>Priority</Text>
          <View style={styles.chipRow}>
            {PRIORITIES.map((p) => (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[styles.chip, priority === p && styles.chipActive]}
              >
                <Text style={styles.chipText}>{p}</Text>
              </Pressable>
            ))}
          </View>

          <PermissionGate permission={PERMISSIONS.TASKS_ASSIGN}>
            <Text style={styles.label}>Assign To</Text>
            <View style={styles.chipRow}>
              {team.map((m) => (
                <Pressable
                  key={m.id}
                  onPress={() => setAssignedTo(m.id)}
                  style={[styles.chip, assignedTo === m.id && styles.chipActive]}
                >
                  <Text style={styles.chipText}>{m.full_name}</Text>
                </Pressable>
              ))}
            </View>
          </PermissionGate>

          <Button title="Save Task" onPress={handleCreate} />
        </Card>
      )}

      <View style={styles.chipRow}>
        {(['all', 'pending', 'in_progress', 'completed', 'cancelled'] as const).map((st) => (
          <Pressable
            key={st}
            onPress={() => setFilter(st)}
            style={[styles.chip, filter === st && styles.chipActive]}
          >
            <Text style={styles.chipText}>{st.replace('_', ' ')}</Text>
          </Pressable>
        ))}
      </View>

      {visibleTasks.length === 0 ? (
        <EmptyState
          title="No tasks in this view"
          description="Create a task or switch status filters above."
        />
      ) : (
        <View style={styles.list}>
          {visibleTasks.map((t) => (
            <Card key={t.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, minWidth: isMobile ? 160 : 220 }}>
                  <Text style={styles.name}>{t.title}</Text>
                  <Text style={styles.meta}>
                    {t.task_code} {t.due_date ? `• Due ${t.due_date}` : ''}
                  </Text>
                </View>
                <View style={styles.rowGap}>
                  <Badge
                    label={t.priority}
                    tone={t.priority === 'urgent' || t.priority === 'high' ? 'danger' : 'primary'}
                  />
                  <Badge
                    label={t.status.replace('_', ' ')}
                    tone={t.status === 'completed' ? 'success' : 'cyan'}
                  />
                </View>
              </View>
              {t.description && <Text style={styles.notes}>{t.description}</Text>}
              <PermissionGate permission={PERMISSIONS.TASKS_UPDATE} mode="write">
                <View style={styles.rowGap}>
                  {t.status === 'pending' && (
                    <Button
                      title="Start"
                      size="sm"
                      variant="outline"
                      onPress={() => handleUpdateStatus(t.id, 'in_progress')}
                    />
                  )}
                  {t.status !== 'completed' && (
                    <Button
                      title="Complete"
                      size="sm"
                      variant="secondary"
                      onPress={() => handleUpdateStatus(t.id, 'completed')}
                    />
                  )}
                </View>
              </PermissionGate>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function TasksScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.TASKS_READ}>
      <TasksContent />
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
  label: { ...typography.caption, color: colors.textHeading },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.borderSubtle },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary, textTransform: 'capitalize' },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
});

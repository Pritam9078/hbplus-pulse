import { Plus } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, Input, LoadingState } from '@/components/common';
import type { SessionCategory, SessionStatus } from '@/constants/app';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { colors, fontFamilies, radii, spacing, typography } from '@/theme';

const CATEGORIES: SessionCategory[] = [
  'fitness',
  'nutrition',
  'yoga',
  'rehabilitation',
  'mental_wellness',
];

interface SessionRow {
  id: string;
  session_code: string;
  category: SessionCategory;
  session_date: string;
  start_time: string;
  end_time: string;
  status: SessionStatus;
  attendance_status: string | null;
  notes: string | null;
  clients?: { full_name: string } | null;
  profiles?: { full_name: string } | null;
}

function SessionsContent() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string }>>([]);
  const [specialists, setSpecialists] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | SessionStatus>('all');

  const [clientId, setClientId] = useState('');
  const [specialistId, setSpecialistId] = useState('');
  const [category, setCategory] = useState<SessionCategory>('fitness');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const [sessRes, clientRes, profRes] = await Promise.all([
      supabase
        .from('sessions')
        .select('*, clients(full_name), profiles!sessions_specialist_profile_id_fkey(full_name)')
        .order('session_date', { ascending: true }),
      supabase.from('clients').select('id, full_name').eq('status', 'active'),
      supabase.from('profiles').select('id, full_name').eq('status', 'active'),
    ]);
    setSessions((sessRes.data ?? []) as SessionRow[]);
    const cList = (clientRes.data ?? []) as Array<{ id: string; full_name: string }>;
    const pList = (profRes.data ?? []) as Array<{ id: string; full_name: string }>;
    setClients(cList);
    setSpecialists(pList);
    if (cList[0] && !clientId) setClientId(cList[0].id);
    if (profile && !specialistId) setSpecialistId(profile.id);
    setLoading(false);
  }, [clientId, specialistId, profile]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSchedule = async () => {
    if (!supabase || !profile || !clientId || !specialistId) return;
    setFeedback(null);
    const { error } = await supabase.from('sessions').insert({
      session_code: `SES-${Math.floor(1000 + Math.random() * 9000)}`,
      client_id: clientId,
      specialist_profile_id: specialistId,
      category,
      session_date: sessionDate,
      start_time: startTime,
      end_time: endTime,
      status: 'scheduled',
      notes: notes.trim() || null,
      created_by: profile.id,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setNotes('');
    setShowCreate(false);
    load();
  };

  const handleStatusUpdate = async (id: string, nextStatus: SessionStatus) => {
    if (!supabase) return;
    setFeedback(null);
    const { error } = await supabase
      .from('sessions')
      .update({
        status: nextStatus,
        attendance_status: nextStatus === 'completed' ? 'attended' : undefined,
      })
      .eq('id', id);
    if (error) setFeedback(error.message);
    else load();
  };

  if (loading) return <LoadingState message="Loading Wellness Sessions..." />;

  const filtered =
    statusFilter === 'all'
      ? sessions
      : sessions.filter((s) => s.status === statusFilter);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Session Management</Text>
          <Text style={styles.subtitle}>
            Schedule sessions with backend overlap validation and attendance tracking.
          </Text>
        </View>
        <PermissionGate permission={PERMISSIONS.SESSIONS_CREATE} mode="write">
          <Button
            title={showCreate ? 'Cancel' : 'Schedule Session'}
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
          <Text style={styles.sectionTitle}>New Wellness Session</Text>
          <Text style={styles.label}>Select Client</Text>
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

          <Text style={styles.label}>Assigned Specialist</Text>
          <View style={styles.chipRow}>
            {specialists.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setSpecialistId(s.id)}
                style={[styles.chip, specialistId === s.id && styles.chipActive]}
              >
                <Text style={styles.chipText}>{s.full_name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Session Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, category === cat && styles.chipActive]}
              >
                <Text style={styles.chipText}>{cat.replace('_', ' ')}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.rowWrap}>
            <Input
              label="Date (YYYY-MM-DD)"
              value={sessionDate}
              onChangeText={setSessionDate}
              containerStyle={
                isMobile ? { width: '100%' } : { flex: 1, minWidth: 160 }
              }
            />
            <Input
              label="Start Time"
              value={startTime}
              onChangeText={setStartTime}
              containerStyle={{ flex: 1, minWidth: isMobile ? 110 : 120 }}
            />
            <Input
              label="End Time"
              value={endTime}
              onChangeText={setEndTime}
              containerStyle={{ flex: 1, minWidth: isMobile ? 110 : 120 }}
            />
          </View>

          <Input label="Session Notes" value={notes} onChangeText={setNotes} />
          <Button title="Create Session" onPress={handleSchedule} />
        </Card>
      )}

      <View style={styles.chipRow}>
        {(['all', 'scheduled', 'completed', 'rescheduled', 'cancelled'] as const).map(
          (st) => (
            <Pressable
              key={st}
              onPress={() => setStatusFilter(st)}
              style={[styles.chip, statusFilter === st && styles.chipActive]}
            >
              <Text style={styles.chipText}>{st}</Text>
            </Pressable>
          )
        )}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          title="No sessions found"
          description="Schedule a session or change your status filter."
        />
      ) : (
        <View style={styles.list}>
          {filtered.map((s) => (
            <Card key={s.id} variant="elevated" padding={isMobile ? 'md' : 'lg'} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, minWidth: isMobile ? 160 : 220 }}>
                  <Text style={styles.name}>
                    {s.clients?.full_name ?? 'Client'} • {s.category.replace('_', ' ')}
                  </Text>
                  <Text style={styles.meta}>
                    {s.session_code} • Specialist: {s.profiles?.full_name ?? 'Assigned'} •{' '}
                    {s.session_date} ({s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)})
                  </Text>
                </View>
                <Badge
                  label={s.status}
                  tone={
                    s.status === 'completed'
                      ? 'success'
                      : s.status === 'cancelled'
                        ? 'danger'
                        : 'cyan'
                  }
                />
              </View>
              {s.notes && <Text style={styles.notes}>{s.notes}</Text>}

              <PermissionGate permission={PERMISSIONS.SESSIONS_UPDATE} mode="write">
                <View style={styles.rowGap}>
                  {s.status !== 'completed' && (
                    <Button
                      title="Mark Completed"
                      size="sm"
                      variant="secondary"
                      onPress={() => handleStatusUpdate(s.id, 'completed')}
                    />
                  )}
                  {s.status === 'scheduled' && (
                    <Button
                      title="Reschedule"
                      size="sm"
                      variant="outline"
                      onPress={() => handleStatusUpdate(s.id, 'rescheduled')}
                    />
                  )}
                  {s.status !== 'cancelled' && (
                    <Button
                      title="Cancel"
                      size="sm"
                      variant="ghost"
                      onPress={() => handleStatusUpdate(s.id, 'cancelled')}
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

export default function SessionsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.SESSIONS_READ}>
      <SessionsContent />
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
  label: { ...typography.caption, fontFamily: fontFamilies.heading, color: colors.textHeading },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.borderSubtle },
  chipActive: { backgroundColor: colors.secondarySoft, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textPrimary, textTransform: 'capitalize' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  list: { gap: spacing.md },
  itemCard: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary, textTransform: 'capitalize' },
  meta: { ...typography.caption, color: colors.textSecondary },
  notes: { ...typography.body, fontSize: 13, color: colors.textPrimary },
});

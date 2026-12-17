import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Card, EmptyState, Input, LoadingState } from '@/components/common';
import { ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { colors, spacing, typography } from '@/theme';
import type { AuditLogEntry } from '@/types/database';

function AuditLogsContent() {
  const { isMobile } = useResponsive();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      setLogs((data ?? []) as AuditLogEntry[]);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <LoadingState message="Loading Security Audit Trail..." />;

  const q = filter.trim().toLowerCase();
  const visible = q
    ? logs.filter(
        (l) =>
          l.action.toLowerCase().includes(q) ||
          l.target_table.toLowerCase().includes(q) ||
          JSON.stringify(l.metadata).toLowerCase().includes(q)
      )
    : logs;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View>
        <Text style={styles.title}>Security & Operational Audit Logs</Text>
        <Text style={styles.subtitle}>
          Immutable trail of logins, domain rejections, approvals, and RBAC changes.
        </Text>
      </View>

      <Card variant="elevated" padding="md">
        <Input
          placeholder="Filter by action (e.g. user.approved, auth.domain_rejected)..."
          value={filter}
          onChangeText={setFilter}
        />
      </Card>

      {visible.length === 0 ? (
        <EmptyState
          title="No audit events found"
          description="Security and administrative events are recorded here automatically."
        />
      ) : (
        <View style={styles.list}>
          {visible.map((log) => (
            <Card key={log.id} variant="elevated" padding="md" style={styles.logCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.action}>{log.action}</Text>
                <Badge
                  label={log.outcome}
                  tone={
                    log.outcome === 'success'
                      ? 'success'
                      : log.outcome === 'denied'
                        ? 'danger'
                        : 'warning'
                  }
                />
              </View>
              <Text style={styles.meta}>
                Target: {log.target_table} ({log.target_id ?? 'n/a'}) •{' '}
                {log.created_at.slice(0, 19).replace('T', ' ')}
              </Text>
              <Text style={styles.meta}>{JSON.stringify(log.metadata)}</Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

export default function AuditLogsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.AUDIT_READ}>
      <AuditLogsContent />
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
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary },
  list: { gap: spacing.sm },
  logCard: { gap: 4 },
  rowBetween: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  action: { ...typography.bodySemiBold, color: colors.primary, flexShrink: 1 },
  meta: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
});

import { Download } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, LoadingState } from '@/components/common';
import { PermissionGate, ProtectedRoute } from '@/features/rbac/components';
import { PERMISSIONS } from '@/features/rbac/permissions';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { colors, radii, spacing, typography } from '@/theme';

function ReportsContent() {
  const { isMobile } = useResponsive();
  const [loading, setLoading] = useState(true);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [exportNote, setExportNote] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [sessRes, taskRes, profRes] = await Promise.all([
        supabase.from('sessions').select('category, status'),
        supabase.from('tasks').select('status'),
        supabase.from('profiles').select('status'),
      ]);

      const catMap: Record<string, number> = {};
      (sessRes.data ?? []).forEach((s: { category: string }) => {
        catMap[s.category] = (catMap[s.category] ?? 0) + 1;
      });

      const tMap: Record<string, number> = {};
      (taskRes.data ?? []).forEach((t: { status: string }) => {
        tMap[t.status] = (tMap[t.status] ?? 0) + 1;
      });

      const pMap: Record<string, number> = {};
      (profRes.data ?? []).forEach((p: { status: string }) => {
        pMap[p.status] = (pMap[p.status] ?? 0) + 1;
      });

      setCategoryCounts(catMap);
      setTaskCounts(tMap);
      setStatusCounts(pMap);
      setLoading(false);
    }
    load();
  }, []);

  const handleExportCsv = () => {
    const rows = [
      ['Metric Group', 'Label', 'Count'],
      ...Object.entries(categoryCounts).map(([k, v]) => ['Session Category', k, String(v)]),
      ...Object.entries(taskCounts).map(([k, v]) => ['Task Status', k, String(v)]),
      ...Object.entries(statusCounts).map(([k, v]) => ['Account Status', k, String(v)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hbplus-pulse-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setExportNote('CSV report downloaded.');
      return;
    }

    setExportNote('CSV export generated (web download supported in browser).');
  };

  if (loading) return <LoadingState message="Compiling Live Supabase Analytics..." />;

  const renderBars = (map: Record<string, number>, barColor: string) => {
    const entries = Object.entries(map);
    const max = Math.max(...entries.map(([, v]) => v), 1);
    if (entries.length === 0) {
      return <Text style={styles.emptyText}>No records available yet.</Text>;
    }
    return entries.map(([label, count]) => (
      <View key={label} style={styles.barRow}>
        <Text numberOfLines={1} style={[styles.barLabel, isMobile && styles.barLabelMobile]}>
          {label.replace('_', ' ')}
        </Text>
        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${Math.max(8, Math.round((count / max) * 100))}%`, backgroundColor: barColor },
            ]}
          />
        </View>
        <Text style={styles.barValue}>{count}</Text>
      </View>
    ));
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Reports & Analytics</Text>
          <Text style={styles.subtitle}>Live operational aggregations queried directly from Supabase.</Text>
        </View>
        <PermissionGate permission={PERMISSIONS.REPORTS_EXPORT} mode="write">
          <Button
            title="Export CSV"
            variant="primary"
            size="sm"
            fullWidth={isMobile}
            leftIcon={<Download size={15} color={colors.textOnPrimary} />}
            onPress={handleExportCsv}
          />
        </PermissionGate>
      </View>

      {exportNote && (
        <Card variant="cyan" padding="md">
          <Text style={{ ...typography.bodyMedium, color: colors.textOnSecondary }}>
            {exportNote}
          </Text>
        </Card>
      )}

      <View style={styles.grid}>
        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xl'}
          style={isMobile ? styles.cardMobile : styles.card}
        >
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Sessions by Category</Text>
            <Badge label="Live" tone="cyan" />
          </View>
          {renderBars(categoryCounts, colors.primary)}
        </Card>

        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xl'}
          style={isMobile ? styles.cardMobile : styles.card}
        >
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Task Completion Breakdown</Text>
            <Badge label="Live" tone="primary" />
          </View>
          {renderBars(taskCounts, colors.secondaryDark)}
        </Card>

        <Card
          variant="elevated"
          padding={isMobile ? 'lg' : 'xl'}
          style={isMobile ? styles.cardMobile : styles.card}
        >
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>User Account Statuses</Text>
            <Badge label="RBAC Scoped" tone="blush" />
          </View>
          {renderBars(statusCounts, colors.primaryLight)}
        </Card>
      </View>
    </ScrollView>
  );
}

export default function ReportsScreen() {
  return (
    <ProtectedRoute permission={PERMISSIONS.REPORTS_READ}>
      <ReportsContent />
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  card: { flex: 1, minWidth: 280, gap: spacing.md },
  cardMobile: { width: '100%', gap: spacing.md },
  cardHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  cardTitle: { ...typography.h3, color: colors.textPrimary },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barLabel: { ...typography.caption, width: 105, color: colors.textSecondary, textTransform: 'capitalize' },
  barLabelMobile: { width: 84 },
  barTrack: { flex: 1, height: 10, borderRadius: radii.pill, backgroundColor: colors.surfaceSoft, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radii.pill },
  barValue: { ...typography.caption, width: 28, textAlign: 'right', color: colors.textPrimary },
  emptyText: { ...typography.caption, color: colors.textMuted },
});

import { Bell, CheckCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, EmptyState, LoadingState } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { colors, spacing, typography } from '@/theme';
import type { NotificationItem } from '@/types/database';

export default function NotificationsScreen() {
  const { isMobile } = useResponsive();
  const { profile } = useAuthStore();
  const { setUnreadNotifications } = useUiStore();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase || !profile) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false });
    const list = (data ?? []) as NotificationItem[];
    setItems(list);
    setUnreadNotifications(list.filter((n) => !n.is_read).length);
    setLoading(false);
  }, [profile, setUnreadNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    if (!supabase) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    load();
  };

  const markAllRead = async () => {
    if (!supabase || !profile) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', profile.id)
      .eq('is_read', false);
    load();
  };

  if (loading) return <LoadingState message="Loading Notifications..." />;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, isMobile && styles.containerMobile]}
    >
      <View style={styles.headerRow}>
        <View style={isMobile ? { width: '100%' } : { flex: 1, minWidth: 240 }}>
          <Text style={styles.title}>Notifications</Text>
          <Text style={styles.subtitle}>Account approvals, role updates, and operational alerts.</Text>
        </View>
        {items.some((i) => !i.is_read) && (
          <Button
            title="Mark All Read"
            size="sm"
            variant="outline"
            leftIcon={<CheckCheck size={15} color={colors.primary} />}
            onPress={markAllRead}
          />
        )}
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell size={22} color={colors.secondaryDark} />}
          title="No notifications"
          description="You will be notified here when assignments or account events occur."
        />
      ) : (
        <View style={styles.list}>
          {items.map((n) => (
            <Card key={n.id} variant={n.is_read ? 'elevated' : 'cyan'} padding={isMobile ? 'md' : 'lg'} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle}>{n.title}</Text>
                <Badge label={n.is_read ? 'Read' : 'Unread'} tone={n.is_read ? 'neutral' : 'primary'} />
              </View>
              <Text style={styles.body}>{n.body}</Text>
              <View style={styles.rowBetween}>
                <Text style={styles.meta}>{n.created_at.slice(0, 16).replace('T', ' ')}</Text>
                {!n.is_read && (
                  <Button title="Mark Read" size="sm" variant="ghost" onPress={() => markRead(n.id)} />
                )}
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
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
  list: { gap: spacing.md },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  itemTitle: { ...typography.h3, color: colors.textPrimary, flex: 1, minWidth: 180 },
  body: { ...typography.body, color: colors.textSecondary },
  meta: { ...typography.caption, color: colors.textMuted },
});

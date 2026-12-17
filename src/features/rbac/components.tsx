import { router } from 'expo-router';
import { ShieldOff } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, type BadgeTone, Button, Card } from '@/components/common';
import { SYSTEM_ROLE_SLUGS } from '@/constants/app';
import { useAuthStore } from '@/store/authStore';
import { colors, radii, spacing, typography } from '@/theme';
import {
  canPerformWriteAction,
  hasAnyPermission,
  hasPermission,
  type PermissionKey,
} from './permissions';

interface PermissionGateProps {
  permission?: PermissionKey | string;
  anyOf?: string[];
  mode?: 'read' | 'write';
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionGate({
  permission,
  anyOf,
  mode = 'read',
  fallback = null,
  children,
}: PermissionGateProps) {
  const { profile, roles, permissions } = useAuthStore();
  const user = profile ? { profile, roles, permissions } : null;

  let allowed = true;
  if (permission) {
    allowed =
      mode === 'write'
        ? canPerformWriteAction(user, permission)
        : hasPermission(user, permission);
  } else if (anyOf && anyOf.length > 0) {
    allowed =
      mode === 'write'
        ? anyOf.some((p) => canPerformWriteAction(user, p))
        : hasAnyPermission(user, anyOf);
  }

  return allowed ? <>{children}</> : <>{fallback}</>;
}

export function AuthorizedAction({
  permission,
  fallback = null,
  children,
}: {
  permission: PermissionKey | string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PermissionGate permission={permission} mode="write" fallback={fallback}>
      {children}
    </PermissionGate>
  );
}

const ROLE_TONE: Record<string, BadgeTone> = {
  [SYSTEM_ROLE_SLUGS.SUPER_ADMIN]: 'primary',
  [SYSTEM_ROLE_SLUGS.ADMIN]: 'cyan',
  [SYSTEM_ROLE_SLUGS.COACH]: 'success',
  [SYSTEM_ROLE_SLUGS.NUTRITIONIST]: 'blush',
  [SYSTEM_ROLE_SLUGS.STAFF]: 'neutral',
};

export function RoleBadge({ slug, name }: { slug: string; name: string }) {
  return <Badge label={name} tone={ROLE_TONE[slug] ?? 'primary'} />;
}

export function AccessDenied({
  title = 'Access Denied',
  description = 'Your current HB+ Pulse role does not include permission to access this module. Contact a Super Admin if you need access.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <View style={styles.deniedWrap}>
      <Card variant="elevated" padding="xxl" style={styles.deniedCard}>
        <View style={styles.deniedIcon}>
          <ShieldOff size={26} color={colors.danger} />
        </View>
        <Badge
          label="403 • RBAC Protected"
          tone="danger"
          style={{ alignSelf: 'center' }}
        />
        <Text style={styles.deniedTitle}>{title}</Text>
        <Text style={styles.deniedBody}>{description}</Text>
        <Button
          title="Return to My Dashboard"
          variant="primary"
          onPress={() => router.replace('/(workspace)')}
        />
      </Card>
    </View>
  );
}

interface ProtectedRouteProps {
  permission?: PermissionKey | string;
  anyOf?: string[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  permission,
  anyOf,
  children,
}: ProtectedRouteProps) {
  return (
    <PermissionGate
      permission={permission}
      anyOf={anyOf}
      mode="read"
      fallback={<AccessDenied />}
    >
      {children}
    </PermissionGate>
  );
}

const styles = StyleSheet.create({
  deniedWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  deniedCard: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    gap: spacing.md,
  },
  deniedIcon: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deniedTitle: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  deniedBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

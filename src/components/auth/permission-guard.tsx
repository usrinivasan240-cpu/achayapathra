'use client';

import { Loader2 } from 'lucide-react';
import { useRbac } from '@/contexts/rbac-context';
import { PermissionCode } from '@/lib/rbac';
import { AccessDenied } from './access-denied';

/**
 * Renders children only when the current role holds the permission.
 * UI-level gate - database rules and workflow checks enforce the same
 * permissions independently (never rely on this alone for security).
 */
export function PermissionGuard({
  permission,
  children,
  fallback,
}: {
  permission: PermissionCode;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { can, isLoading, role } = useRbac();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!can(permission)) {
    return (
      fallback ?? <AccessDenied requiredPermission={permission} role={role} />
    );
  }

  return <>{children}</>;
}

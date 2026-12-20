'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { doc } from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { UserProfile } from '@/lib/types';
import {
  RoleCode,
  PermissionCode,
  RoleOverrides,
  effectivePermissionsForRole,
  resolveRole,
  isAdminRole,
} from '@/lib/rbac';
import { rbacConfigDocRef, RbacConfigDoc } from '@/services/rbac-config-service';

interface RbacState {
  role: RoleCode;
  permissions: readonly PermissionCode[];
  roleOverrides: RoleOverrides;
  can: (permission: PermissionCode) => boolean;
  canAny: (permissions: readonly PermissionCode[]) => boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isLoading: boolean;
  accountStatus: string;
  isSuspended: boolean;
}

const RbacContext = createContext<RbacState | undefined>(undefined);

export function RbacProvider({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: profile, isLoading: profileLoading } = useDoc<UserProfile>(userDocRef);

  const rolesAdminRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'roles_admin', user.uid);
  }, [firestore, user]);

  const { data: rolesAdminDoc, isLoading: rolesAdminLoading } = useDoc(rolesAdminRef);

  // Live-editable permission overrides (realtime snapshot).
  const rbacConfigRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return rbacConfigDocRef(firestore);
  }, [firestore, user]);

  const { data: rbacConfig, isLoading: rbacConfigLoading } = useDoc<RbacConfigDoc>(rbacConfigRef);

  const value = useMemo<RbacState>(() => {
    const role = resolveRole({
      legacyRole: profile?.role ?? null,
      rbacRoleCode: (profile as (UserProfile & { rbacRoleCode?: unknown }) | null)?.rbacRoleCode,
      email: user?.email ?? null,
      hasRolesAdminDoc: !!rolesAdminDoc,
      isAuthenticated: !!user,
    });

    const accountStatus = (profile as (UserProfile & { accountStatus?: string }) | null)?.accountStatus ?? 'active';
    const isSuspended = accountStatus === 'suspended';

    const overrides = rbacConfig?.overrides ?? {};
    const permissions = effectivePermissionsForRole(role, overrides);

    const evaluate = (p: PermissionCode) => !isSuspended && permissions.includes(p);

    return {
      role,
      permissions,
      roleOverrides: overrides,
      can: evaluate,
      canAny: (ps) => !isSuspended && ps.some((p) => permissions.includes(p)),
      // Legacy compatibility: admin flags keep existing admin gates working.
      isAdmin: !isSuspended && isAdminRole(role),
      isSuperAdmin: role === 'SUPER_ADMIN' && !isSuspended,
      isLoading: isUserLoading || (!!user && (profileLoading || rolesAdminLoading || rbacConfigLoading)),
      accountStatus,
      isSuspended,
    };
  }, [profile, rolesAdminDoc, rbacConfig, user, isUserLoading, profileLoading, rolesAdminLoading, rbacConfigLoading]);

  return <RbacContext.Provider value={value}>{children}</RbacContext.Provider>;
}

export function useRbac(): RbacState {
  const context = useContext(RbacContext);
  if (!context) throw new Error('useRbac must be used within an RbacProvider.');
  return context;
}

export function useCan(permission: PermissionCode): boolean {
  return useRbac().can(permission);
}

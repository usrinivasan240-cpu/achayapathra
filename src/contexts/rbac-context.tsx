'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { doc } from 'firebase/firestore';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { UserProfile } from '@/lib/types';
import {
  RoleCode,
  PermissionCode,
  can as roleCan,
  canAny as roleCanAny,
  permissionsForRole,
  resolveRole,
  isAdminRole,
} from '@/lib/rbac';

interface RbacState {
  role: RoleCode;
  permissions: readonly PermissionCode[];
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

    const evaluate = (p: PermissionCode) => !isSuspended && roleCan(role, p);

    return {
      role,
      permissions: permissionsForRole(role),
      can: evaluate,
      canAny: (ps) => !isSuspended && roleCanAny(role, ps),
      // Legacy compatibility: admin flags keep existing admin gates working.
      isAdmin: !isSuspended && isAdminRole(role),
      isSuperAdmin: role === 'SUPER_ADMIN' && !isSuspended,
      isLoading: isUserLoading || (!!user && (profileLoading || rolesAdminLoading)),
      accountStatus,
      isSuspended,
    };
  }, [profile, rolesAdminDoc, user, isUserLoading, profileLoading, rolesAdminLoading]);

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

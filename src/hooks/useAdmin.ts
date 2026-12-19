'use client';
import { useRbac } from '@/contexts/rbac-context';

/**
 * A hook to determine if the current user has administrative privileges.
 * Backed by the central RBAC service (Platform Admin or Super Admin).
 * @returns An object containing `isAdmin` (boolean) and `isAdminLoading` (boolean).
 */
export function useAdmin() {
  const { isAdmin, isLoading } = useRbac();
  return { isAdmin, isAdminLoading: isLoading };
}

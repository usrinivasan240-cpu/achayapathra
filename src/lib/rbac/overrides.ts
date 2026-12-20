import { ALL_PERMISSIONS, PermissionCode } from './permissions';
import { ROLE_PERMISSIONS, RoleCode } from './roles';

// ============================================
// LIVE PERMISSION OVERRIDES
// ============================================
// Role → permission mappings can be adjusted at runtime (stored in
// rbac_config/role_permissions). Code defaults in ROLE_PERMISSIONS remain the
// baseline; overrides only grant or revoke on top of it.

export interface RoleOverride {
  granted?: PermissionCode[];
  revoked?: PermissionCode[];
}

export type RoleOverrides = Partial<Record<RoleCode, RoleOverride>>;

export function effectivePermissionsForRole(
  role: RoleCode,
  overrides?: RoleOverrides | null
): readonly PermissionCode[] {
  // The Super Admin can never be locked out by configuration.
  if (role === 'SUPER_ADMIN') return ALL_PERMISSIONS;

  const base = ROLE_PERMISSIONS[role] ?? [];
  const override = overrides?.[role];
  if (!override) return base;

  const set = new Set<PermissionCode>(base);
  for (const p of override.revoked ?? []) set.delete(p);
  for (const p of override.granted ?? []) set.add(p);
  return Array.from(set);
}

/**
 * Diff a desired permission set against the code defaults for a role,
 * producing the minimal override record.
 */
export function computeOverride(role: RoleCode, desired: readonly PermissionCode[]): RoleOverride {
  const base = new Set<PermissionCode>(ROLE_PERMISSIONS[role] ?? []);
  const wanted = new Set(desired);
  return {
    granted: desired.filter((p) => !base.has(p)),
    revoked: [...base].filter((p) => !wanted.has(p)),
  };
}

export function isEmptyOverride(override: RoleOverride | undefined): boolean {
  return !override || ((override.granted?.length ?? 0) === 0 && (override.revoked?.length ?? 0) === 0);
}

import { ALL_PERMISSIONS, PermissionCode } from './permissions';

// ============================================
// ROLE ARCHITECTURE
// ============================================

export const ROLE_CODES = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'INDIVIDUAL_DONOR',
  'ORGANIZATION_DONOR',
  'NGO',
  'VOLUNTEER',
  'GUEST',
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

export const ROLE_DEFINITIONS: Record<RoleCode, { name: string; description: string; rank: number }> = {
  SUPER_ADMIN: {
    name: 'Super Admin',
    description: 'Highest platform authority. Manages users, roles, permissions, verification, settings and security.',
    rank: 100,
  },
  PLATFORM_ADMIN: {
    name: 'Platform Admin',
    description: 'Operational administrator. Manages donations, NGOs, donors, volunteers, complaints and certificates.',
    rank: 80,
  },
  NGO: {
    name: 'NGO',
    description: 'Verified non-profit. Discovers and accepts donations, coordinates volunteers and collection.',
    rank: 60,
  },
  ORGANIZATION_DONOR: {
    name: 'Organisation Donor',
    description: 'Food donation account operating on behalf of an organisation.',
    rank: 50,
  },
  INDIVIDUAL_DONOR: {
    name: 'Individual Donor',
    description: 'Personal food donation account.',
    rank: 50,
  },
  VOLUNTEER: {
    name: 'Volunteer',
    description: 'Picks up and delivers donations assigned to them.',
    rank: 40,
  },
  GUEST: {
    name: 'Guest',
    description: 'Unauthenticated visitor. Public pages only.',
    rank: 0,
  },
};

// Base modules every signed-in member of the platform gets.
const BASE_MEMBER: PermissionCode[] = [
  'dashboard.view',
  'impact.view',
  'leaderboard.view',
  'maps.view',
  'notifications.view',
  'certificates.view',
  'rewards.view',
  'emergency.view',
  'complaints.submit',
  'public_impact.view',
  'team.view',
  'settings.view',
  'qr.verify',
];

const DONOR_BASE: PermissionCode[] = [
  ...BASE_MEMBER,
  'donations.create',
  'donations.view_own',
  'donations.update_own',
  'donations.cancel',
  'tracking.view_own',
  'qr.generate',
  'ai.food_safety.use',
];

export const ROLE_PERMISSIONS: Record<RoleCode, readonly PermissionCode[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,

  PLATFORM_ADMIN: [
    ...BASE_MEMBER,
    'donations.create',
    'donations.view_all',
    'donations.view_own',
    'donations.update_own',
    'donations.approve',
    'donations.cancel',
    'donations.oversight',
    'ngo.view',
    'ngo.verify',
    'volunteers.manage',
    'volunteers.assign',
    'volunteers.verify',
    'donors.verify',
    'organizations.manage',
    'organizations.verify',
    'tracking.view_all',
    'tracking.view_own',
    'qr.generate',
    'ai.insights.view',
    'ai.food_safety.use',
    'analytics.global.view',
    'complaints.resolve',
    'complaints.oversight',
    'users.view',
    'admin.panel.view',
    'emergency.command',
    'food_finder.view',
    'volunteer_dashboard.view',
    'volunteer_profile.view',
    'revenue.view',
    'carbon.view',
    'future_intelligence.view',
  ],

  NGO: [
    ...BASE_MEMBER,
    'ngo.view',
    'donations.view_all',
    'donations.approve',
    'donations.view_own',
    'volunteers.assign',
    'volunteer_dashboard.view',
    'food_finder.view',
    'tracking.view_all',
    'tracking.view_own',
    'qr.generate',
    'ai.insights.view',
    'ai.food_safety.use',
    'carbon.view',
  ],

  ORGANIZATION_DONOR: [
    ...DONOR_BASE,
    'organizations.manage',
    'corporate_dashboard.view',
    'revenue.view',
  ],

  INDIVIDUAL_DONOR: [...DONOR_BASE],

  VOLUNTEER: [
    ...BASE_MEMBER,
    'food_finder.view',
    'volunteer_dashboard.view',
    'volunteer_profile.view',
    'tracking.view_own',
    'qr.generate',
    'ai.food_safety.use',
  ],

  GUEST: ['public_impact.view', 'team.view', 'leaderboard.view'],
};

// ============================================
// PERMISSION CHECKS
// ============================================

export function can(role: RoleCode, permission: PermissionCode): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAny(role: RoleCode, permissions: readonly PermissionCode[]): boolean {
  return permissions.some((p) => can(role, p));
}

export function canAll(role: RoleCode, permissions: readonly PermissionCode[]): boolean {
  return permissions.every((p) => can(role, p));
}

export function permissionsForRole(role: RoleCode): readonly PermissionCode[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function isAdminRole(role: RoleCode): boolean {
  return role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN';
}

export function outranks(actor: RoleCode, target: RoleCode): boolean {
  return ROLE_DEFINITIONS[actor].rank > ROLE_DEFINITIONS[target].rank;
}

// ============================================
// LEGACY MAPPING
// ============================================
// The existing app stores a legacy `role` string on user documents
// (donor | receiver | volunteer | ngo | admin | corporate | government).
// Map those to the new RBAC identities so existing data keeps working.

export type LegacyUserRole = 'donor' | 'receiver' | 'volunteer' | 'ngo' | 'admin' | 'corporate' | 'government';

const LEGACY_ROLE_MAP: Record<LegacyUserRole, RoleCode> = {
  admin: 'PLATFORM_ADMIN',
  donor: 'INDIVIDUAL_DONOR',
  receiver: 'INDIVIDUAL_DONOR',
  volunteer: 'VOLUNTEER',
  ngo: 'NGO',
  corporate: 'ORGANIZATION_DONOR',
  government: 'PLATFORM_ADMIN',
};

// Bootstrap: this account is always Super Admin. Backend-controlled (code), not client-writable.
export const SUPER_ADMIN_EMAILS: readonly string[] = ['usrinivasan240@gmail.com'];

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  return !!email && SUPER_ADMIN_EMAILS.includes(email.toLowerCase());
}

export function isValidRoleCode(code: unknown): code is RoleCode {
  return typeof code === 'string' && (ROLE_CODES as readonly string[]).includes(code);
}

export function mapLegacyRole(legacy: string | null | undefined): RoleCode {
  if (!legacy) return 'GUEST';
  return LEGACY_ROLE_MAP[legacy as LegacyUserRole] ?? 'GUEST';
}

export interface RoleResolutionInput {
  legacyRole?: string | null;
  rbacRoleCode?: unknown;
  email?: string | null;
  hasRolesAdminDoc?: boolean;
  isAuthenticated: boolean;
}

export function resolveRole(input: RoleResolutionInput): RoleCode {
  if (!input.isAuthenticated) return 'GUEST';
  if (isSuperAdminEmail(input.email)) return 'SUPER_ADMIN';
  if (isValidRoleCode(input.rbacRoleCode)) return input.rbacRoleCode;
  if (input.hasRolesAdminDoc) return 'PLATFORM_ADMIN';
  return mapLegacyRole(input.legacyRole);
}

// Roles that no ordinary user may ever assign to themselves or others.
export const PRIVILEGED_ROLES: readonly RoleCode[] = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

// Roles that may be chosen at public registration.
export const SELF_REGISTRABLE_ROLES: readonly RoleCode[] = [
  'INDIVIDUAL_DONOR',
  'ORGANIZATION_DONOR',
  'NGO',
  'VOLUNTEER',
];

export function canAssignRole(actor: RoleCode, targetRole: RoleCode): boolean {
  if (!can(actor, 'roles.manage')) return false;
  // Only Super Admin may mint admin-tier roles.
  if (PRIVILEGED_ROLES.includes(targetRole) && actor !== 'SUPER_ADMIN') return false;
  return outranks(actor, targetRole) || actor === 'SUPER_ADMIN';
}

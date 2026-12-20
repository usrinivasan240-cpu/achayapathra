import { describe, it, expect } from 'vitest';
import {
  can,
  canAny,
  canAssignRole,
  resolveRole,
  mapLegacyRole,
  ROLE_CODES,
  ROLE_PERMISSIONS,
  ALL_PERMISSIONS,
  effectivePermissionsForRole,
  computeOverride,
  isEmptyOverride,
  type PermissionCode,
} from '../index';

describe('role resolution', () => {
  it('unauthenticated users are GUEST', () => {
    expect(resolveRole({ isAuthenticated: false })).toBe('GUEST');
  });

  it('super admin email wins over everything', () => {
    expect(
      resolveRole({
        isAuthenticated: true,
        email: 'usrinivasan240@gmail.com',
        legacyRole: 'donor',
        rbacRoleCode: 'VOLUNTEER',
      })
    ).toBe('SUPER_ADMIN');
  });

  it('valid rbacRoleCode takes precedence over legacy role', () => {
    expect(
      resolveRole({ isAuthenticated: true, legacyRole: 'donor', rbacRoleCode: 'NGO' })
    ).toBe('NGO');
  });

  it('invalid rbacRoleCode falls back to legacy mapping', () => {
    expect(
      resolveRole({ isAuthenticated: true, legacyRole: 'volunteer', rbacRoleCode: 'HACKER' })
    ).toBe('VOLUNTEER');
  });

  it('maps every legacy role', () => {
    expect(mapLegacyRole('admin')).toBe('PLATFORM_ADMIN');
    expect(mapLegacyRole('donor')).toBe('INDIVIDUAL_DONOR');
    expect(mapLegacyRole('receiver')).toBe('INDIVIDUAL_DONOR');
    expect(mapLegacyRole('volunteer')).toBe('VOLUNTEER');
    expect(mapLegacyRole('ngo')).toBe('NGO');
    expect(mapLegacyRole('corporate')).toBe('ORGANIZATION_DONOR');
    expect(mapLegacyRole('government')).toBe('PLATFORM_ADMIN');
    expect(mapLegacyRole(undefined)).toBe('GUEST');
  });
});

describe('permission matrix', () => {
  it('guests can only see public pages', () => {
    expect(can('GUEST', 'public_impact.view')).toBe(true);
    expect(can('GUEST', 'dashboard.view')).toBe(false);
    expect(can('GUEST', 'donations.create')).toBe(false);
    expect(can('GUEST', 'users.manage')).toBe(false);
  });

  it('donors manage their own donations but never all of them', () => {
    expect(can('INDIVIDUAL_DONOR', 'donations.create')).toBe(true);
    expect(can('INDIVIDUAL_DONOR', 'donations.view_own')).toBe(true);
    expect(can('INDIVIDUAL_DONOR', 'donations.view_all')).toBe(false);
    expect(can('INDIVIDUAL_DONOR', 'donations.approve')).toBe(false);
    expect(can('INDIVIDUAL_DONOR', 'roles.manage')).toBe(false);
  });

  it('NGOs can accept donations and assign volunteers but cannot manage users', () => {
    expect(can('NGO', 'donations.view_all')).toBe(true);
    expect(can('NGO', 'donations.approve')).toBe(true);
    expect(can('NGO', 'volunteers.assign')).toBe(true);
    expect(can('NGO', 'users.manage')).toBe(false);
    expect(can('NGO', 'system.settings.manage')).toBe(false);
  });

  it('volunteers cannot approve donations or manage roles', () => {
    expect(can('VOLUNTEER', 'donations.approve')).toBe(false);
    expect(can('VOLUNTEER', 'roles.manage')).toBe(false);
    expect(can('VOLUNTEER', 'volunteer_profile.view')).toBe(true);
  });

  it('platform admins manage operations but not privileges', () => {
    expect(can('PLATFORM_ADMIN', 'donations.oversight')).toBe(true);
    expect(can('PLATFORM_ADMIN', 'users.view')).toBe(true);
    expect(can('PLATFORM_ADMIN', 'roles.manage')).toBe(false);
    expect(can('PLATFORM_ADMIN', 'permissions.manage')).toBe(false);
    expect(can('PLATFORM_ADMIN', 'audit_logs.view')).toBe(false);
    expect(can('PLATFORM_ADMIN', 'system.settings.manage')).toBe(false);
    expect(can('PLATFORM_ADMIN', 'master_control.view')).toBe(false);
  });

  it('super admin holds every permission', () => {
    for (const perm of ALL_PERMISSIONS) {
      expect(can('SUPER_ADMIN', perm), perm).toBe(true);
    }
  });

  it('only super admin can manage roles/permissions/settings', () => {
    for (const role of ROLE_CODES) {
      const expected = role === 'SUPER_ADMIN';
      expect(can(role, 'roles.manage'), role).toBe(expected);
      expect(can(role, 'permissions.manage'), role).toBe(expected);
      expect(can(role, 'system.settings.manage'), role).toBe(expected);
      expect(can(role, 'audit_logs.view'), role).toBe(expected);
    }
  });

  it('canAny works across a permission set', () => {
    expect(canAny('NGO', ['roles.manage', 'ngo.view'])).toBe(true);
    expect(canAny('NGO', ['roles.manage', 'users.manage'])).toBe(false);
  });
});

describe('role assignment boundaries', () => {
  it('platform admin cannot mint admin-tier roles', () => {
    expect(canAssignRole('PLATFORM_ADMIN', 'SUPER_ADMIN')).toBe(false);
    expect(canAssignRole('PLATFORM_ADMIN', 'PLATFORM_ADMIN')).toBe(false);
    expect(canAssignRole('PLATFORM_ADMIN', 'NGO')).toBe(false); // no roles.manage at all
  });

  it('super admin can assign every valid role', () => {
    for (const role of ROLE_CODES) {
      expect(canAssignRole('SUPER_ADMIN', role), role).toBe(true);
    }
  });

  it('ordinary users cannot assign roles', () => {
    for (const role of ['INDIVIDUAL_DONOR', 'NGO', 'VOLUNTEER'] as const) {
      expect(canAssignRole(role, 'VOLUNTEER')).toBe(false);
    }
  });
});

describe('role definitions', () => {
  it('every role has a permission list', () => {
    for (const role of ROLE_CODES) {
      expect(Array.isArray(ROLE_PERMISSIONS[role])).toBe(true);
    }
  });
});

describe('live permission overrides', () => {
  it('grants and revokes on top of code defaults', () => {
    const overrides = {
      NGO: { granted: ['roles.manage' as const], revoked: ['carbon.view' as const] },
    };
    const eff = effectivePermissionsForRole('NGO', overrides);
    expect(eff).toContain('roles.manage');
    expect(eff).not.toContain('carbon.view');
    expect(eff).toContain('ngo.view'); // untouched default
  });

  it('no overrides means code defaults', () => {
    expect(effectivePermissionsForRole('VOLUNTEER', {})).toEqual(ROLE_PERMISSIONS.VOLUNTEER);
  });

  it('Super Admin can never be locked out by overrides', () => {
    const eff = effectivePermissionsForRole('SUPER_ADMIN', {
      SUPER_ADMIN: { revoked: ALL_PERMISSIONS as unknown as PermissionCode[] },
    });
    expect(eff.length).toBe(ALL_PERMISSIONS.length);
  });

  it('computeOverride produces the minimal diff and round-trips', () => {
    const desired = [...ROLE_PERMISSIONS.PLATFORM_ADMIN].filter((p) => p !== 'carbon.view');
    desired.push('roles.manage');
    const o = computeOverride('PLATFORM_ADMIN', desired);
    expect(o.granted).toEqual(['roles.manage']);
    expect(o.revoked).toEqual(['carbon.view']);
    const eff = effectivePermissionsForRole('PLATFORM_ADMIN', { PLATFORM_ADMIN: o });
    expect(new Set(eff)).toEqual(new Set(desired));
  });

  it('unchanged role produces an empty override', () => {
    const o = computeOverride('GUEST', [...ROLE_PERMISSIONS.GUEST]);
    expect(isEmptyOverride(o)).toBe(true);
  });
});

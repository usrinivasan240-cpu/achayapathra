import { describe, it, expect } from 'vitest';
import { can, RoleCode, PermissionCode, ROLE_CODES } from '../index';
import { NAVIGATION, permissionForPath, ROUTE_PERMISSIONS } from '../navigation';

// Executable checklist: what each access identity must be able to do.
// Each entry is [role, route-or-permission, expected].

const routeAccess: [RoleCode, string, boolean][] = [
  // GUEST - public only
  ['GUEST', '/public-impact', true],
  ['GUEST', '/team', true],
  ['GUEST', '/dashboard', false],
  ['GUEST', '/donations/list', false],
  ['GUEST', '/master-control', false],
  ['GUEST', '/admin', false],
  ['GUEST', '/tracking', false],

  // INDIVIDUAL_DONOR
  ['INDIVIDUAL_DONOR', '/dashboard', true],
  ['INDIVIDUAL_DONOR', '/donations/list', true],
  ['INDIVIDUAL_DONOR', '/tracking', true],
  ['INDIVIDUAL_DONOR', '/qr-verification', true],
  ['INDIVIDUAL_DONOR', '/food-safety', true],
  ['INDIVIDUAL_DONOR', '/live-maps', true],
  ['INDIVIDUAL_DONOR', '/certificates', true],
  ['INDIVIDUAL_DONOR', '/rewards', true],
  ['INDIVIDUAL_DONOR', '/emergency', true],
  ['INDIVIDUAL_DONOR', '/complaints', true],
  ['INDIVIDUAL_DONOR', '/ngo', false],
  ['INDIVIDUAL_DONOR', '/volunteer-dashboard', false],
  ['INDIVIDUAL_DONOR', '/admin', false],
  ['INDIVIDUAL_DONOR', '/master-control', false],

  // ORGANIZATION_DONOR
  ['ORGANIZATION_DONOR', '/dashboard', true],
  ['ORGANIZATION_DONOR', '/donations/list', true],
  ['ORGANIZATION_DONOR', '/corporate-dashboard', true],
  ['ORGANIZATION_DONOR', '/master-control', false],

  // NGO
  ['NGO', '/dashboard', true],
  ['NGO', '/ngo', true],
  ['NGO', '/donations/list', true],
  ['NGO', '/volunteer-dashboard', true],
  ['NGO', '/ai-insights', true],
  ['NGO', '/food-safety', true],
  ['NGO', '/master-control', false],
  ['NGO', '/admin', false],

  // VOLUNTEER
  ['VOLUNTEER', '/dashboard', true],
  ['VOLUNTEER', '/volunteer-dashboard', true],
  ['VOLUNTEER', '/volunteer-profile', true],
  ['VOLUNTEER', '/tracking', true],
  ['VOLUNTEER', '/qr-verification', true],
  ['VOLUNTEER', '/food-safety', true],
  ['VOLUNTEER', '/ngo', false],
  ['VOLUNTEER', '/admin', false],
  ['VOLUNTEER', '/master-control', false],

  // PLATFORM_ADMIN
  ['PLATFORM_ADMIN', '/admin', true],
  ['PLATFORM_ADMIN', '/revenue-dashboard', true],
  ['PLATFORM_ADMIN', '/ngo', true],
  ['PLATFORM_ADMIN', '/master-control', false],
  ['PLATFORM_ADMIN', '/master-control/users', false],

  // SUPER_ADMIN
  ['SUPER_ADMIN', '/dashboard', true],
  ['SUPER_ADMIN', '/admin', true],
  ['SUPER_ADMIN', '/master-control', true],
  ['SUPER_ADMIN', '/master-control/users', true],
  ['SUPER_ADMIN', '/master-control/roles', true],
  ['SUPER_ADMIN', '/master-control/permissions', true],
  ['SUPER_ADMIN', '/master-control/verification', true],
  ['SUPER_ADMIN', '/master-control/audit-logs', true],
  ['SUPER_ADMIN', '/master-control/security', true],
  ['SUPER_ADMIN', '/master-control/settings', true],
  ['SUPER_ADMIN', '/master-control/analytics', true],
  ['SUPER_ADMIN', '/master-control/donations', true],
  ['SUPER_ADMIN', '/master-control/ai-config', true],
];

describe('route access per role (executable checklist)', () => {
  for (const [role, path, expected] of routeAccess) {
    it(`${role} ${expected ? 'can' : 'cannot'} open ${path}`, () => {
      const required = permissionForPath(path);
      if (required === null) {
        // Unmapped route = no RBAC requirement (public/none)
        expect(expected).toBe(true);
      } else {
        expect(can(role, required), `requires ${required}`).toBe(expected);
      }
    });
  }
});

describe('navigation visibility', () => {
  it('every nav item has a permission that at least one role holds', () => {
    for (const section of NAVIGATION) {
      for (const item of section.items) {
        const holders = ROLE_CODES.filter((r) => can(r, item.permission as PermissionCode));
        expect(holders.length, `${item.label} (${item.permission})`).toBeGreaterThan(0);
      }
    }
  });

  it('guest sees no private nav items', () => {
    for (const section of NAVIGATION) {
      for (const item of section.items) {
        if (['/public-impact', '/team', '/leaderboard'].includes(item.href)) continue;
        expect(can('GUEST', item.permission as PermissionCode), item.label).toBe(false);
      }
    }
  });

  it('every role-mapped route has a nav entry or is a sub-route', () => {
    // /profile is served by the mobile bottom nav; the rest must be reachable from the sidebar.
    const BOTTOM_NAV_ROUTES = ['/profile'];
    for (const route of Object.keys(ROUTE_PERMISSIONS)) {
      if (BOTTOM_NAV_ROUTES.includes(route)) continue;
      const inNav = NAVIGATION.some((s) =>
        s.items.some((i) => i.href === route || i.href.startsWith(route + '/'))
      );
      const isSubRoute = Object.keys(ROUTE_PERMISSIONS).some(
        (other) => other !== route && route.startsWith(other + '/')
      );
      expect(inNav || isSubRoute, `${route} unreachable from navigation`).toBe(true);
    }
  });
});

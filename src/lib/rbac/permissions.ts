// ============================================
// PERMISSION CATALOG
// ============================================
// Every capability in Achayapathra is expressed as a permission code.
// Never check role names directly in UI or business logic - check permissions.

export const PERMISSIONS = {
  // Core
  'dashboard.view': { module: 'core', action: 'view', description: 'View the main dashboard' },
  'impact.view': { module: 'core', action: 'view', description: 'View impact statistics' },
  'leaderboard.view': { module: 'core', action: 'view', description: 'View the leaderboard' },

  // Donations
  'donations.create': { module: 'donations', action: 'create', description: 'Create donations' },
  'donations.view_own': { module: 'donations', action: 'view_own', description: 'View own donations' },
  'donations.view_all': { module: 'donations', action: 'view_all', description: 'View all donations' },
  'donations.update_own': { module: 'donations', action: 'update_own', description: 'Edit own donations while status permits' },
  'donations.approve': { module: 'donations', action: 'approve', description: 'Approve / accept donations' },
  'donations.cancel': { module: 'donations', action: 'cancel', description: 'Cancel donations' },
  'donations.oversight': { module: 'donations', action: 'oversight', description: 'Full donation oversight (moderation)' },

  // NGO
  'ngo.view': { module: 'ngo', action: 'view', description: 'Access the NGO portal' },
  'ngo.verify': { module: 'ngo', action: 'verify', description: 'Verify NGO accounts' },

  // Volunteers
  'volunteers.manage': { module: 'volunteers', action: 'manage', description: 'Manage volunteers' },
  'volunteers.assign': { module: 'volunteers', action: 'assign', description: 'Assign volunteer tasks' },

  // Tracking & QR
  'tracking.view_own': { module: 'tracking', action: 'view_own', description: 'Track own donations' },
  'tracking.view_all': { module: 'tracking', action: 'view_all', description: 'Track any donation' },
  'qr.generate': { module: 'qr', action: 'generate', description: 'Generate QR verification tokens' },
  'qr.verify': { module: 'qr', action: 'verify', description: 'Verify QR tokens' },

  // AI
  'ai.insights.view': { module: 'ai', action: 'insights.view', description: 'View AI insight hubs' },
  'ai.food_safety.use': { module: 'ai', action: 'food_safety.use', description: 'Use Food Safety AI' },
  'ai.config.manage': { module: 'ai', action: 'config.manage', description: 'Configure AI features' },

  // Analytics
  'analytics.global.view': { module: 'analytics', action: 'global.view', description: 'View platform-wide analytics' },

  // Complaints
  'complaints.submit': { module: 'complaints', action: 'submit', description: 'Submit complaints' },
  'complaints.resolve': { module: 'complaints', action: 'resolve', description: 'Resolve complaints' },
  'complaints.oversight': { module: 'complaints', action: 'oversight', description: 'Oversee all complaints' },

  // Administration
  'users.view': { module: 'users', action: 'view', description: 'View user accounts' },
  'users.manage': { module: 'users', action: 'manage', description: 'Activate / suspend / edit users' },
  'roles.manage': { module: 'roles', action: 'manage', description: 'Assign roles to users' },
  'permissions.manage': { module: 'permissions', action: 'manage', description: 'Manage role-permission mappings' },
  'audit_logs.view': { module: 'audit', action: 'view', description: 'Read audit logs' },
  'system.settings.manage': { module: 'system', action: 'settings.manage', description: 'Change platform settings' },
  'security.view': { module: 'security', action: 'view', description: 'Access the security centre' },
  'master_control.view': { module: 'master_control', action: 'view', description: 'Access the Master Control Centre' },
  'admin.panel.view': { module: 'admin', action: 'panel.view', description: 'Access the admin panel' },

  // Verification queues
  'donors.verify': { module: 'verification', action: 'donors', description: 'Verify donor accounts' },
  'volunteers.verify': { module: 'verification', action: 'volunteers', description: 'Verify volunteer accounts' },
  'organizations.manage': { module: 'organizations', action: 'manage', description: 'Manage organisation profiles' },
  'organizations.verify': { module: 'organizations', action: 'verify', description: 'Verify organisations' },

  // Modules
  'maps.view': { module: 'maps', action: 'view', description: 'View live maps' },
  'certificates.view': { module: 'certificates', action: 'view', description: 'View certificates' },
  'rewards.view': { module: 'rewards', action: 'view', description: 'View rewards & gamification' },
  'notifications.view': { module: 'notifications', action: 'view', description: 'View notifications' },
  'emergency.view': { module: 'emergency', action: 'view', description: 'View the emergency centre' },
  'emergency.command': { module: 'emergency', action: 'command', description: 'Command emergency operations' },
  'public_impact.view': { module: 'public', action: 'impact.view', description: 'View public impact' },
  'team.view': { module: 'public', action: 'team.view', description: 'View the team page' },
  'settings.view': { module: 'settings', action: 'view', description: 'Access personal settings' },
  'revenue.view': { module: 'revenue', action: 'view', description: 'View the revenue dashboard' },
  'carbon.view': { module: 'carbon', action: 'view', description: 'View carbon dashboard' },
  'future_intelligence.view': { module: 'ai', action: 'future_intelligence.view', description: 'View future intelligence' },
  'food_finder.view': { module: 'services', action: 'food_finder.view', description: 'Find food (receiver flows)' },
  'volunteer_dashboard.view': { module: 'services', action: 'volunteer_dashboard.view', description: 'Access volunteer dashboard' },
  'volunteer_profile.view': { module: 'services', action: 'volunteer_profile.view', description: 'Access volunteer profile' },
  'corporate_dashboard.view': { module: 'dashboards', action: 'corporate', description: 'Corporate dashboard' },
  'government_dashboard.view': { module: 'dashboards', action: 'government', description: 'Government dashboard' },
  'receiver_dashboard.view': { module: 'dashboards', action: 'receiver', description: 'Receiver dashboard' },
} as const;

export type PermissionCode = keyof typeof PERMISSIONS;

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as PermissionCode[];

export function isPermissionCode(code: string): code is PermissionCode {
  return code in PERMISSIONS;
}

export function permissionsByModule(): Record<string, PermissionCode[]> {
  const grouped: Record<string, PermissionCode[]> = {};
  for (const code of ALL_PERMISSIONS) {
    const mod = PERMISSIONS[code].module;
    (grouped[mod] ??= []).push(code);
  }
  return grouped;
}

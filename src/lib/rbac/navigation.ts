import type { PermissionCode } from './permissions';

// ============================================
// NAVIGATION MODEL
// ============================================
// Single source of truth for both the desktop sidebar and mobile bottom nav.
// A nav entry renders only if the current role holds its permission.

export interface NavItemDef {
  href: string;
  label: string;
  icon: string; // lucide icon key, mapped in the sidebar component
  permission: PermissionCode;
  featured?: boolean;
}

export interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

export const NAVIGATION: NavSectionDef[] = [
  {
    title: 'Core',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard', permission: 'dashboard.view' },
      { href: '/donations/list', label: 'All Donations', icon: 'Gift', permission: 'donations.view_own' },
      { href: '/impact', label: 'Our Impact', icon: 'BarChart', permission: 'impact.view' },
      { href: '/leaderboard', label: 'Leaderboard', icon: 'Trophy', permission: 'leaderboard.view' },
    ],
  },
  {
    title: 'Services',
    items: [
      { href: '/ngo', label: 'NGO Portal', icon: 'ShieldCheck', permission: 'ngo.view', featured: true },
      { href: '/corporate-dashboard', label: 'Corporate Dashboard', icon: 'Building2', permission: 'corporate_dashboard.view', featured: true },
      { href: '/government-dashboard', label: 'Government Dashboard', icon: 'Landmark', permission: 'government_dashboard.view', featured: true },
      { href: '/receiver-dashboard', label: 'Find Food', icon: 'Users', permission: 'food_finder.view' },
      { href: '/volunteer-dashboard', label: 'Volunteer', icon: 'Hand', permission: 'volunteer_dashboard.view' },
      { href: '/volunteer-profile', label: 'Volunteer Profile', icon: 'User', permission: 'volunteer_profile.view' },
    ],
  },
  {
    title: 'AI & Intelligence',
    items: [
      { href: '/ai-insights', label: 'AI Insights Hub', icon: 'Cpu', permission: 'ai.insights.view' },
      { href: '/future-intelligence', label: 'Future Intelligence', icon: 'Zap', permission: 'future_intelligence.view' },
      { href: '/food-safety', label: 'Food Safety AI', icon: 'ShieldCheck', permission: 'ai.food_safety.use' },
      { href: '/carbon-dashboard', label: 'Carbon Dashboard', icon: 'Leaf', permission: 'carbon.view' },
    ],
  },
  {
    title: 'Tracking & Verification',
    items: [
      { href: '/tracking', label: 'Donation Tracking', icon: 'Truck', permission: 'tracking.view_own' },
      { href: '/live-maps', label: 'Live Maps', icon: 'Map', permission: 'maps.view' },
      { href: '/qr-verification', label: 'QR Verification', icon: 'QrCode', permission: 'qr.verify' },
    ],
  },
  {
    title: 'Centre',
    items: [
      { href: '/notifications', label: 'Notifications', icon: 'Bell', permission: 'notifications.view' },
      { href: '/certificates', label: 'Certificates', icon: 'Award', permission: 'certificates.view' },
      { href: '/rewards', label: 'Rewards & Gamification', icon: 'Flame', permission: 'rewards.view' },
      { href: '/emergency', label: 'Emergency Centre', icon: 'AlertTriangle', permission: 'emergency.view' },
      { href: '/complaints', label: 'Complaint System', icon: 'MessageSquare', permission: 'complaints.submit' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { href: '/admin', label: 'Admin Panel', icon: 'ShieldCheck', permission: 'admin.panel.view', featured: true },
      { href: '/revenue-dashboard', label: 'Revenue Dashboard', icon: 'Wallet', permission: 'revenue.view' },
      { href: '/master-control', label: 'Master Control Centre', icon: 'Lock', permission: 'master_control.view', featured: true },
    ],
  },
  {
    title: 'Platform',
    items: [
      { href: '/public-impact', label: 'Public Impact', icon: 'Globe', permission: 'public_impact.view' },
      { href: '/team', label: 'Achayapathra Team', icon: 'MessageSquare', permission: 'team.view' },
      { href: '/settings', label: 'Settings', icon: 'Settings', permission: 'settings.view' },
    ],
  },
];

// Routes mapped to the permission they require. Used by the central route guard.
// Longest prefix wins.
export const ROUTE_PERMISSIONS: Record<string, PermissionCode> = {
  '/dashboard': 'dashboard.view',
  '/donations': 'donations.view_own',
  '/impact': 'impact.view',
  '/leaderboard': 'leaderboard.view',
  '/ngo': 'ngo.view',
  '/corporate-dashboard': 'corporate_dashboard.view',
  '/government-dashboard': 'government_dashboard.view',
  '/receiver-dashboard': 'food_finder.view',
  '/volunteer-dashboard': 'volunteer_dashboard.view',
  '/volunteer-profile': 'volunteer_profile.view',
  '/ai-insights': 'ai.insights.view',
  '/future-intelligence': 'future_intelligence.view',
  '/food-safety': 'ai.food_safety.use',
  '/carbon-dashboard': 'carbon.view',
  '/tracking': 'tracking.view_own',
  '/live-maps': 'maps.view',
  '/qr-verification': 'qr.verify',
  '/notifications': 'notifications.view',
  '/certificates': 'certificates.view',
  '/rewards': 'rewards.view',
  '/emergency': 'emergency.view',
  '/complaints': 'complaints.submit',
  '/admin': 'admin.panel.view',
  '/revenue-dashboard': 'revenue.view',
  '/master-control': 'master_control.view',
  '/public-impact': 'public_impact.view',
  '/team': 'team.view',
  '/settings': 'settings.view',
  '/profile': 'settings.view',
};

export function permissionForPath(pathname: string): PermissionCode | null {
  const matches = Object.keys(ROUTE_PERMISSIONS)
    .filter((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))
    .sort((a, b) => b.length - a.length);
  return matches.length > 0 ? ROUTE_PERMISSIONS[matches[0]] : null;
}

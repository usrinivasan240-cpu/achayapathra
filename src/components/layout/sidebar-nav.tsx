'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HeartHandshake,
  LayoutDashboard,
  Gift,
  Trophy,
  BarChart,
  Users,
  Hand,
  Settings,
  ShieldCheck,
  MessageSquare,
  Cpu,
  MapPin,
  Truck,
  Bell,
  Award,
  Flame,
  AlertTriangle,
  Leaf,
  QrCode,
  Search,
  Map,
  Building2,
  Landmark,
  Wallet,
  User,
  FileText,
  Zap,
  Globe,
  Lock,
  KeyRound,
  BadgeCheck,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-context';
import { useRbac } from '@/contexts/rbac-context';
import { NAVIGATION, NavItemDef } from '@/lib/rbac/navigation';
import { PermissionCode } from '@/lib/rbac';
import * as React from 'react';

const ICONS: Record<string, React.ElementType> = {
  LayoutDashboard, Gift, BarChart, Trophy, ShieldCheck, Building2, Landmark,
  Users, Hand, User, Cpu, Zap, Leaf, Truck, Map, QrCode, Bell, Award, Flame,
  AlertTriangle, MessageSquare, Wallet, Lock, Globe, Settings, MapPin, Search,
  FileText, KeyRound, BadgeCheck, ShieldAlert,
};

const MASTER_CONTROL_NAV: { href: string; label: string; icon: string }[] = [
  { href: '/master-control', label: 'Global Dashboard', icon: 'LayoutDashboard' },
  { href: '/master-control/users', label: 'User Management', icon: 'Users' },
  { href: '/master-control/roles', label: 'Role Management', icon: 'ShieldCheck' },
  { href: '/master-control/permissions', label: 'Permission Management', icon: 'KeyRound' },
  { href: '/master-control/verification', label: 'NGO Verification', icon: 'BadgeCheck' },
  { href: '/master-control/verification?tab=donor', label: 'Donor Verification', icon: 'BadgeCheck' },
  { href: '/master-control/verification?tab=volunteer', label: 'Volunteer Verification', icon: 'BadgeCheck' },
  { href: '/master-control/donations', label: 'Donation Oversight', icon: 'Gift' },
  { href: '/master-control/analytics', label: 'Platform Analytics', icon: 'BarChart' },
  { href: '/master-control/ai-config', label: 'AI Configuration', icon: 'Cpu' },
  { href: '/master-control/audit-logs', label: 'Audit Logs', icon: 'FileText' },
  { href: '/master-control/security', label: 'Security Centre', icon: 'Lock' },
  { href: '/emergency', label: 'Emergency Command', icon: 'AlertTriangle' },
  { href: '/complaints', label: 'Complaints Oversight', icon: 'MessageSquare' },
  { href: '/master-control/settings', label: 'System Configuration', icon: 'Settings' },
];

function NavItem({ href, label, icon, isActive, isFeatured, isDanger }: {
  href: string; label: string; icon: React.ElementType; isActive: boolean; isFeatured?: boolean; isDanger?: boolean;
}) {
  const Icon = icon;
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
        isActive && 'bg-muted text-primary font-medium',
        isFeatured && 'bg-primary/10 text-primary font-bold hover:bg-primary/20 border-l-4 border-primary',
        isDanger && 'text-destructive hover:text-destructive'
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function NavSection({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <>
      <div className={cn('my-3 px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest', className)}>{title}</div>
      {children}
    </>
  );
}

export function SidebarNavContent() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { can, isSuperAdmin, isLoading } = useRbac();

  const renderItem = (item: NavItemDef) => {
    if (!can(item.permission as PermissionCode)) return null;
    return (
      <NavItem
        key={item.href}
        href={item.href}
        label={item.label}
        icon={ICONS[item.icon] ?? LayoutDashboard}
        isActive={pathname === item.href || pathname.startsWith(item.href + '/')}
        isFeatured={item.featured}
      />
    );
  };

  return (
    <>
      <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold font-headline">
          <HeartHandshake className="h-6 w-6 text-primary" />
          <span>{t('header.title')}</span>
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto">
        <nav className="grid items-start px-2 text-sm font-medium lg:px-4 space-y-1 mt-4 pb-4">
          {!isLoading && isSuperAdmin && (
            <div className="mb-4 rounded-xl border-2 border-primary/40 bg-primary/5 p-2">
              <NavSection title="⚡ Master Control Centre" className="text-primary">
                {MASTER_CONTROL_NAV.map((item) => (
                  <NavItem
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={ICONS[item.icon] ?? LayoutDashboard}
                    isActive={pathname === item.href.split('?')[0]}
                  />
                ))}
              </NavSection>
            </div>
          )}

          {NAVIGATION.map((section) => {
            const items = section.items.map(renderItem).filter(Boolean);
            if (items.length === 0) return null;
            return (
              <NavSection key={section.title} title={section.title}>
                {items}
              </NavSection>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t text-[10px] text-muted-foreground uppercase text-center font-bold tracking-widest">
        Achayapathra v3.0 — Circular Food Economy
      </div>
    </>
  );
}

export function SidebarNav() {
  return (
    <div className="flex h-full max-h-screen flex-col gap-2">
      <SidebarNavContent />
    </div>
  );
}

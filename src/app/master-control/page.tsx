'use client';

import Link from 'next/link';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Users, ShieldCheck, FileText, AlertTriangle, ArrowRight } from 'lucide-react';
import { UserProfile } from '@/lib/types';
import { ROLE_DEFINITIONS, resolveRole } from '@/lib/rbac';

interface AuditLogDoc {
  action: string;
  actorUserId: string;
  actorRole?: string;
  resourceType: string;
  resourceId: string;
  timestamp?: { toDate?: () => Date } | null;
}

function formatWhen(ts: AuditLogDoc['timestamp']): string {
  const date = ts && typeof ts === 'object' && 'toDate' in ts && ts.toDate ? ts.toDate() : null;
  return date ? date.toLocaleString() : 'just now';
}

export default function MasterControlHome() {
  const firestore = useFirestore();
  const { user } = useUser();

  const usersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(usersQuery);

  const auditQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'audit_logs'), orderBy('timestamp', 'desc'), limit(8)) : null),
    [firestore]
  );
  const { data: auditLogs } = useCollection<AuditLogDoc>(auditQuery);

  const roleCounts: Record<string, number> = {};
  for (const u of users ?? []) {
    const role = resolveRole({
      legacyRole: u.role,
      rbacRoleCode: (u as UserProfile & { rbacRoleCode?: unknown }).rbacRoleCode,
      email: u.email,
      isAuthenticated: true,
    });
    roleCounts[role] = (roleCounts[role] ?? 0) + 1;
  }

  const suspended = (users ?? []).filter(
    (u) => (u as UserProfile & { accountStatus?: string }).accountStatus === 'suspended'
  ).length;

  const stats = [
    { label: 'Total Users', value: usersLoading ? '…' : String(users?.length ?? 0), icon: Users, href: '/master-control/users' },
    { label: 'Suspended', value: suspended, icon: AlertTriangle, href: '/master-control/users' },
    { label: 'Audit Records', value: String(auditLogs?.length ?? 0), icon: FileText, href: '/master-control/audit-logs' },
    { label: 'Admin Roles', value: (roleCounts.SUPER_ADMIN ?? 0) + (roleCounts.PLATFORM_ADMIN ?? 0), icon: ShieldCheck, href: '/master-control/roles' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardContent className="flex items-center gap-4 pt-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                  <s.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold leading-none">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-headline text-base">
              <Users className="h-4 w-4 text-primary" /> Accounts by Role
            </CardTitle>
            <CardDescription>Resolved from legacy role + RBAC role code.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(roleCounts).length === 0 && (
              <p className="text-sm text-muted-foreground">No users loaded.</p>
            )}
            {Object.entries(roleCounts).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                <span className="font-medium">{ROLE_DEFINITIONS[role as keyof typeof ROLE_DEFINITIONS]?.name ?? role}</span>
                <Badge variant="secondary">{count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-headline text-base">
                <Activity className="h-4 w-4 text-primary" /> Recent Activity
              </CardTitle>
              <CardDescription>Latest audit records.</CardDescription>
            </div>
            <Link href="/master-control/audit-logs" className="flex items-center gap-1 text-xs text-primary hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {(auditLogs ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No audit records yet.</p>
            )}
            {(auditLogs ?? []).map((log, i) => (
              <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                <div>
                  <span className="font-mono font-medium">{log.action}</span>
                  <span className="ml-2 text-muted-foreground">{log.resourceType}/{log.resourceId}</span>
                </div>
                <span className="text-muted-foreground">{formatWhen(log.timestamp)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {user && (
        <p className="text-xs text-muted-foreground">
          Signed in as <span className="font-medium">{user.email}</span>
        </p>
      )}
    </div>
  );
}

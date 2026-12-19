'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck } from 'lucide-react';
import { ROLE_CODES, ROLE_DEFINITIONS, ROLE_PERMISSIONS } from '@/lib/rbac';

const ROLE_COLORS: Record<string, string> = {
  SUPER_ADMIN: 'border-red-300 bg-red-50 text-red-700',
  PLATFORM_ADMIN: 'border-purple-300 bg-purple-50 text-purple-700',
  NGO: 'border-green-300 bg-green-50 text-green-700',
  ORGANIZATION_DONOR: 'border-orange-300 bg-orange-50 text-orange-700',
  INDIVIDUAL_DONOR: 'border-amber-300 bg-amber-50 text-amber-700',
  VOLUNTEER: 'border-blue-300 bg-blue-50 text-blue-700',
  GUEST: 'border-slate-300 bg-slate-50 text-slate-700',
};

export default function RoleManagementPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-headline text-lg font-bold">
          <ShieldCheck className="h-5 w-5 text-primary" /> Role Management
        </h2>
        <p className="text-sm text-muted-foreground">
          The seven RBAC identities and how many permissions each holds. Role definitions are versioned in code
          (<code className="text-xs">src/lib/rbac/roles.ts</code>); assignments are managed in User Management.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ROLE_CODES.map((role) => {
          const def = ROLE_DEFINITIONS[role];
          const perms = ROLE_PERMISSIONS[role];
          return (
            <Card key={role} className={`border ${ROLE_COLORS[role] ?? ''}`}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{def.name}</CardTitle>
                  <Badge variant="outline">{perms.length} permissions</Badge>
                </div>
                <CardDescription className="text-xs">{def.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Role code</p>
                <code className="text-sm font-semibold">{role}</code>
                <p className="mt-2 text-[11px] uppercase tracking-wide text-muted-foreground">Hierarchy rank</p>
                <p className="text-sm font-semibold">{def.rank}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Role → Permission Matrix</CardTitle>
          <CardDescription>✓ = granted. Managed centrally; the same matrix drives navigation, guards and tests.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-3 font-semibold">Permission</th>
                {ROLE_CODES.map((r) => (
                  <th key={r} className="px-1 py-2 text-center font-semibold" title={ROLE_DEFINITIONS[r].name}>
                    {r.split('_').map((w) => w[0]).join('')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from(new Set(ROLE_CODES.flatMap((r) => ROLE_PERMISSIONS[r]))).sort().map((perm) => (
                <tr key={perm} className="border-b last:border-0">
                  <td className="py-1.5 pr-3 font-mono">{perm}</td>
                  {ROLE_CODES.map((r) => (
                    <td key={r} className="px-1 py-1.5 text-center">
                      {ROLE_PERMISSIONS[r].includes(perm) ? <span className="text-emerald-600">✓</span> : <span className="text-muted-foreground/40">–</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Column codes: SA = Super Admin, PA = Platform Admin, NGO, OD = Organisation Donor, ID = Individual Donor, VO = Volunteer, GU = Guest.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

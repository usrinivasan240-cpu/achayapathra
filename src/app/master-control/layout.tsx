'use client';

import { ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { useRbac } from '@/contexts/rbac-context';
import { ROLE_DEFINITIONS } from '@/lib/rbac';

export default function MasterControlLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRbac();
  return (
    <PermissionGuard permission="master_control.view">
      <div className="border-b-2 border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-4 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-headline text-xl font-bold leading-tight">Master Control Centre</h1>
              <p className="text-xs text-muted-foreground">Super Admin workspace · Achayapathra</p>
            </div>
          </div>
          <Badge variant="outline" className="border-primary/40 text-primary">
            {ROLE_DEFINITIONS[role].name}
          </Badge>
        </div>
      </div>
      <div className="p-4 md:p-6">{children}</div>
    </PermissionGuard>
  );
}

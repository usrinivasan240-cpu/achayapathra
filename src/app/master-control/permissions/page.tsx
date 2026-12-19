'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { KeyRound } from 'lucide-react';
import { permissionsByModule, PERMISSIONS, ROLE_CODES } from '@/lib/rbac';
import { ROLE_PERMISSIONS } from '@/lib/rbac';

// small helper: which roles hold a permission
function rolesWith(perm: keyof typeof PERMISSIONS) {
  return ROLE_CODES.filter((r) => ROLE_PERMISSIONS[r].includes(perm));
}

export default function PermissionManagementPage() {
  const grouped = permissionsByModule();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-headline text-lg font-bold">
          <KeyRound className="h-5 w-5 text-primary" /> Permission Management
        </h2>
        <p className="text-sm text-muted-foreground">
          The full permission catalog, grouped by module, with the roles that hold each permission.
          Permission codes are the only thing code checks against - never role names.
        </p>
      </div>

      {Object.entries(grouped).map(([module, perms]) => (
        <Card key={module}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground">{module}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {perms.map((perm) => (
              <div key={perm} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
                <div>
                  <code className="text-sm font-semibold">{perm}</code>
                  <p className="text-xs text-muted-foreground">{PERMISSIONS[perm].description}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rolesWith(perm).map((r) => (
                    <Badge key={r} variant="secondary" className="text-[10px]">{r}</Badge>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { saveRoleOverrides } from '@/services/rbac-config-service';
import {
  ROLE_CODES,
  ROLE_DEFINITIONS,
  ROLE_PERMISSIONS,
  PERMISSIONS,
  PermissionCode,
  RoleCode,
  RoleOverrides,
  computeOverride,
  effectivePermissionsForRole,
  isEmptyOverride,
  permissionsByModule,
} from '@/lib/rbac';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Save, RotateCcw, ShieldCheck, Lock, Loader2 } from 'lucide-react';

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
  const firestore = useFirestore();
  const { user } = useUser();
  const { role: myRole, roleOverrides, can } = useRbac();
  const { toast } = useToast();

  const [selectedRole, setSelectedRole] = useState<RoleCode>('PLATFORM_ADMIN');
  const [draft, setDraft] = useState<Set<PermissionCode>>(new Set());
  const [saving, setSaving] = useState(false);

  const editable = can('permissions.manage') && selectedRole !== 'SUPER_ADMIN';
  const basePermissions = useMemo(() => new Set(ROLE_PERMISSIONS[selectedRole]), [selectedRole]);
  const currentEffective = useMemo(
    () => effectivePermissionsForRole(selectedRole, roleOverrides),
    [selectedRole, roleOverrides]
  );

  // Re-sync the draft whenever the role or the live config changes.
  useEffect(() => {
    setDraft(new Set(currentEffective));
  }, [currentEffective]);

  const grouped = permissionsByModule();
  const dirty =
    draft.size !== currentEffective.length || currentEffective.some((p) => !draft.has(p));

  function toggle(permission: PermissionCode) {
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }

  async function persist(overrides: RoleOverrides, message: string) {
    if (!firestore || !user) return;
    setSaving(true);
    try {
      await saveRoleOverrides(firestore, { uid: user.uid, role: myRole }, overrides);
      toast({ title: message, description: `Applied live to ${ROLE_DEFINITIONS[selectedRole].name}.` });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Save failed', description: String(e) });
    } finally {
      setSaving(false);
    }
  }

  async function save() {
    const override = computeOverride(selectedRole, [...draft]);
    const next: RoleOverrides = { ...roleOverrides };
    if (isEmptyOverride(override)) delete next[selectedRole];
    else next[selectedRole] = override;
    await persist(next, 'Permissions updated');
  }

  async function resetToDefaults() {
    const next: RoleOverrides = { ...roleOverrides };
    delete next[selectedRole];
    await persist(next, 'Reset to code defaults');
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-headline text-lg font-bold">
          <ShieldCheck className="h-5 w-5 text-primary" /> Role Management
        </h2>
        <p className="text-sm text-muted-foreground">
          Live-editable permission matrix. Changes are stored in
          <code className="mx-1 text-xs">rbac_config/role_permissions</code>, applied in realtime,
          and audited. Code defaults in <code className="text-xs">src/lib/rbac/roles.ts</code> remain the baseline.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {ROLE_CODES.map((role) => {
          const count = effectivePermissionsForRole(role, roleOverrides).length;
          const isSelected = selectedRole === role;
          return (
            <button
              key={role}
              onClick={() => setSelectedRole(role)}
              className={`rounded-lg border p-3 text-left transition-all ${ROLE_COLORS[role]} ${
                isSelected ? 'ring-2 ring-primary ring-offset-1' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <p className="truncate text-xs font-bold">{ROLE_DEFINITIONS[role].name}</p>
              <p className="text-[10px] opacity-70">{count} permissions</p>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base">
              {ROLE_DEFINITIONS[selectedRole].name}
              <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">{selectedRole}</span>
            </CardTitle>
            <CardDescription className="text-xs">
              {draft.size} of {Object.keys(PERMISSIONS).length} permissions selected
              {dirty && <Badge variant="outline" className="ml-2 border-amber-400 text-amber-700">unsaved</Badge>}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={resetToDefaults} disabled={!editable || saving || !roleOverrides[selectedRole]}>
              <RotateCcw className="mr-1 h-4 w-4" /> Reset defaults
            </Button>
            <Button size="sm" onClick={save} disabled={!editable || saving || !dirty}>
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
              Save changes
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {selectedRole === 'SUPER_ADMIN' && (
            <p className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <Lock className="h-4 w-4" /> Super Admin always holds every permission and cannot be edited,
              so the platform owner can never be locked out.
            </p>
          )}
          {Object.entries(grouped).map(([module, perms]) => (
            <div key={module}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{module}</p>
              <div className="grid gap-1.5 md:grid-cols-2">
                {perms.map((perm) => {
                  const checked = draft.has(perm);
                  const isBase = basePermissions.has(perm);
                  const overridden = checked !== isBase;
                  return (
                    <label
                      key={perm}
                      className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted/50"
                    >
                      <Checkbox
                        checked={checked}
                        disabled={!editable || saving}
                        onCheckedChange={() => toggle(perm)}
                      />
                      <code className="text-xs">{perm}</code>
                      {overridden && (
                        <Badge
                          variant="secondary"
                          className={`ml-auto text-[9px] ${checked ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                        >
                          {checked ? '+ granted' : '− revoked'}
                        </Badge>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

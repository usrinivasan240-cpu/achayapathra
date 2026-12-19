'use client';

import { useMemo, useState } from 'react';
import { collection, doc, updateDoc } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { UserProfile } from '@/lib/types';
import { RoleCode, ROLE_CODES, ROLE_DEFINITIONS, canAssignRole, resolveRole } from '@/lib/rbac';
import { logAudit } from '@/lib/audit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Search, UserX, UserCheck, ShieldCheck } from 'lucide-react';

type ManagedUser = UserProfile & { rbacRoleCode?: RoleCode; accountStatus?: string };

export default function UserManagementPage() {
  const firestore = useFirestore();
  const { user: currentUser } = useUser();
  const { role: actorRole, can } = useRbac();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const usersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: users, isLoading } = useCollection<ManagedUser>(usersQuery);

  const resolved = useMemo(
    () =>
      (users ?? []).map((u) => ({
        ...u,
        resolvedRole: resolveRole({
          legacyRole: u.role,
          rbacRoleCode: u.rbacRoleCode,
          email: u.email,
          isAuthenticated: true,
        }),
        status: u.accountStatus ?? 'active',
      })),
    [users]
  );

  const filtered = resolved.filter((u) => {
    const matchesSearch =
      !search ||
      u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.resolvedRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  async function setAccountStatus(u: ManagedUser & { resolvedRole: RoleCode }, status: 'active' | 'suspended') {
    if (!firestore || !currentUser) return;
    if (u.id === currentUser.uid) {
      toast({ variant: 'destructive', title: 'Not allowed', description: 'You cannot change your own account status.' });
      return;
    }
    setBusyId(u.id);
    try {
      await updateDoc(doc(firestore, 'users', u.id), { accountStatus: status });
      await logAudit(firestore, {
        actorUserId: currentUser.uid,
        actorRole,
        action: status === 'suspended' ? 'user.suspended' : 'user.activated',
        resourceType: 'user',
        resourceId: u.id,
        metadata: { targetEmail: u.email },
      });
      toast({ title: status === 'suspended' ? 'Account suspended' : 'Account activated', description: u.email });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Action failed', description: String(e) });
    } finally {
      setBusyId(null);
    }
  }

  async function assignRole(u: ManagedUser & { resolvedRole: RoleCode }, newRole: RoleCode) {
    if (!firestore || !currentUser) return;
    if (u.id === currentUser.uid) {
      toast({ variant: 'destructive', title: 'Not allowed', description: 'You cannot change your own role.' });
      return;
    }
    if (!canAssignRole(actorRole, newRole)) {
      await logAudit(firestore, {
        actorUserId: currentUser.uid,
        actorRole,
        action: 'role.assignment_denied',
        resourceType: 'user',
        resourceId: u.id,
        metadata: { attemptedRole: newRole },
      });
      toast({ variant: 'destructive', title: 'Not permitted', description: `Your role cannot assign ${newRole}.` });
      return;
    }
    setBusyId(u.id);
    try {
      await updateDoc(doc(firestore, 'users', u.id), { rbacRoleCode: newRole });
      await logAudit(firestore, {
        actorUserId: currentUser.uid,
        actorRole,
        action: 'user.role_changed',
        resourceType: 'user',
        resourceId: u.id,
        metadata: { from: u.resolvedRole, to: newRole },
      });
      toast({ title: 'Role updated', description: `${u.email} → ${newRole}` });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Action failed', description: String(e) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <ShieldCheck className="h-5 w-5 text-primary" /> User Management
        </CardTitle>
        <CardDescription>
          Search accounts, suspend or activate them, and assign roles. Every action is audited.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLE_CODES.map((r) => (
                <SelectItem key={r} value={r}>{ROLE_DEFINITIONS[r].name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">Loading users…</TableCell></TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground">No users match.</TableCell></TableRow>
              )}
              {filtered.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-medium">{u.displayName || 'Unnamed'}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={u.resolvedRole}
                      onValueChange={(v) => assignRole(u, v as RoleCode)}
                      disabled={busyId === u.id || !can('roles.manage')}
                    >
                      <SelectTrigger className="h-8 w-[190px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_CODES.map((r) => (
                          <SelectItem key={r} value={r} disabled={!canAssignRole(actorRole, r)}>
                            {ROLE_DEFINITIONS[r].name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === 'suspended' ? 'destructive' : 'secondary'}>
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {u.status === 'suspended' ? (
                      <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => setAccountStatus(u, 'active')}>
                        <UserCheck className="mr-1 h-4 w-4" /> Activate
                      </Button>
                    ) : (
                      <Button size="sm" variant="destructive" disabled={busyId === u.id} onClick={() => setAccountStatus(u, 'suspended')}>
                        <UserX className="mr-1 h-4 w-4" /> Suspend
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">
          Role assignment follows the hierarchy: only Super Admin can mint admin-tier roles; nobody can change their own role.
        </p>
      </CardContent>
    </Card>
  );
}

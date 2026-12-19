'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, doc, updateDoc } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { UserProfile } from '@/lib/types';
import { resolveRole } from '@/lib/rbac';
import { logAudit } from '@/lib/audit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { BadgeCheck, CheckCircle2, XCircle } from 'lucide-react';

type VerifiableUser = UserProfile & { rbacRoleCode?: string; accountStatus?: string; organizationName?: string };

function VerificationContent() {
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get('tab') ?? 'ngo';
  const firestore = useFirestore();
  const { user } = useUser();
  const { role } = useRbac();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const usersQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: users, isLoading } = useCollection<VerifiableUser>(usersQuery);

  const byRole = useMemo(() => {
    const groups: Record<string, (VerifiableUser & { resolvedRole: string })[]> = { ngo: [], donor: [], volunteer: [] };
    for (const u of users ?? []) {
      const r = resolveRole({ legacyRole: u.role, rbacRoleCode: u.rbacRoleCode, email: u.email, isAuthenticated: true });
      const withRole = { ...u, resolvedRole: r };
      if (r === 'NGO') groups.ngo.push(withRole);
      else if (r === 'VOLUNTEER') groups.volunteer.push(withRole);
      else if (r === 'INDIVIDUAL_DONOR' || r === 'ORGANIZATION_DONOR') groups.donor.push(withRole);
    }
    return groups;
  }, [users]);

  async function decide(u: VerifiableUser, approve: boolean, kind: 'ngo' | 'donor' | 'volunteer') {
    if (!firestore || !user) return;
    setBusyId(u.id);
    try {
      await updateDoc(doc(firestore, 'users', u.id), {
        verified: approve,
        verificationStatus: approve ? 'verified' : 'rejected',
      });
      await logAudit(firestore, {
        actorUserId: user.uid,
        actorRole: role,
        action: approve ? `${kind}.verified` : 'user.rejected',
        resourceType: kind,
        resourceId: u.id,
        metadata: { targetEmail: u.email },
      });
      toast({ title: approve ? 'Account verified' : 'Account rejected', description: u.email });
    } catch (e) {
      toast({ variant: 'destructive', title: 'Action failed', description: String(e) });
    } finally {
      setBusyId(null);
    }
  }

  function Queue({ kind, rows }: { kind: 'ngo' | 'donor' | 'volunteer'; rows: (VerifiableUser & { resolvedRole: string })[] }) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Account</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead className="text-right">Decision</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableRow><TableCell colSpan={3} className="text-center text-sm text-muted-foreground">Loading…</TableCell></TableRow>}
            {!isLoading && rows.length === 0 && (
              <TableRow><TableCell colSpan={3} className="text-center text-sm text-muted-foreground">Queue empty.</TableCell></TableRow>
            )}
            {rows.map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <p className="font-medium">{u.organizationName || u.displayName || 'Unnamed'}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </TableCell>
                <TableCell>
                  <Badge variant={u.verified ? 'secondary' : 'outline'}>
                    {u.verified ? 'Verified' : 'Pending review'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" disabled={busyId === u.id} onClick={() => decide(u, true, kind)}>
                      <CheckCircle2 className="mr-1 h-4 w-4" /> Verify
                    </Button>
                    <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => decide(u, false, kind)}>
                      <XCircle className="mr-1 h-4 w-4" /> Reject
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <BadgeCheck className="h-5 w-5 text-primary" /> Verification Queues
        </CardTitle>
        <CardDescription>Review NGO, donor and volunteer accounts before granting verified status.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={defaultTab}>
          <TabsList>
            <TabsTrigger value="ngo">NGO ({byRole.ngo.length})</TabsTrigger>
            <TabsTrigger value="donor">Donors ({byRole.donor.length})</TabsTrigger>
            <TabsTrigger value="volunteer">Volunteers ({byRole.volunteer.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="ngo" className="mt-4"><Queue kind="ngo" rows={byRole.ngo} /></TabsContent>
          <TabsContent value="donor" className="mt-4"><Queue kind="donor" rows={byRole.donor} /></TabsContent>
          <TabsContent value="volunteer" className="mt-4"><Queue kind="volunteer" rows={byRole.volunteer} /></TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default function VerificationPage() {
  return (
    <Suspense>
      <VerificationContent />
    </Suspense>
  );
}

'use client';

import { collection } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { useRbac } from '@/contexts/rbac-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Lock, ShieldCheck, AlertTriangle, KeyRound, Database, Fingerprint } from 'lucide-react';
import { SUPER_ADMIN_EMAILS } from '@/lib/rbac';
import { UserProfile } from '@/lib/types';

const POLICIES = [
  { icon: Database, title: 'Firestore rules enforce roles', text: 'Reads/writes are authorised server-side by role functions in firestore.rules - the UI is never the only gate.' },
  { icon: KeyRound, title: 'Privileged fields are locked', text: 'Clients cannot write rbacRoleCode / accountStatus / role_admin fields on their own user document.' },
  { icon: ShieldCheck, title: 'No self-promotion', text: 'Rules reject any role change where the actor is the target, or where a non-Super-Admin attempts to mint admin roles.' },
  { icon: Fingerprint, title: 'Single-use QR tokens', text: 'QR verification tokens are hashed, expire, and are consumed exactly once inside a Firestore transaction.' },
  { icon: AlertTriangle, title: 'Suspension is enforced', text: 'Suspended accounts lose both UI permissions and database write access.' },
  { icon: Lock, title: 'Append-only audit trail', text: 'Administrative actions are recorded in audit_logs, readable only by Super Admin.' },
];

export default function SecurityCentrePage() {
  const firestore = useFirestore();
  const { role, isSuperAdmin } = useRbac();

  const usersQuery = useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore]);
  const { data: users } = useCollection<UserProfile & { accountStatus?: string }>(usersQuery);

  const suspended = (users ?? []).filter((u) => u.accountStatus === 'suspended').length;
  const pendingVerify = (users ?? []).filter((u) => !u.verified).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-headline text-lg font-bold">
          <Lock className="h-5 w-5 text-primary" /> Security Centre
        </h2>
        <p className="text-sm text-muted-foreground">Platform security posture at a glance.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Your Role', value: role, tone: isSuperAdmin ? 'text-red-600' : 'text-primary' },
          { label: 'Super Admin Bootstraps', value: String(SUPER_ADMIN_EMAILS.length), tone: '' },
          { label: 'Suspended Accounts', value: String(suspended), tone: suspended ? 'text-amber-600' : '' },
          { label: 'Pending Verification', value: String(pendingVerify), tone: '' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-6">
              <p className={`text-xl font-bold ${s.tone}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {POLICIES.map((p) => (
          <Card key={p.title}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <p.icon className="h-4 w-4 text-primary" /> {p.title}
                <Badge variant="secondary" className="ml-auto text-[10px]">enforced</Badge>
              </CardTitle>
              <CardDescription className="text-xs">{p.text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}

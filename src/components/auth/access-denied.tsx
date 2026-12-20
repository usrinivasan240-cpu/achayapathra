'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { ShieldX, Globe, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/firebase';

export function AccessDenied({
  requiredPermission,
  role,
}: {
  requiredPermission?: string;
  role?: string;
}) {
  const auth = useAuth();
  const router = useRouter();

  async function handleSignOut() {
    try {
      await signOut(auth);
    } finally {
      router.push('/');
    }
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <ShieldX className="h-8 w-8 text-destructive" />
      </div>
      <h1 className="font-headline text-2xl font-bold">Access Denied</h1>
      <p className="max-w-md text-muted-foreground">
        Your account does not have permission to view this page.
        {requiredPermission && (
          <>
            {' '}Required permission:{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{requiredPermission}</code>
          </>
        )}
        {role && (
          <>
            {' '}Your role: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{role}</code>
          </>
        )}
      </p>
      {role === 'GUEST' && (
        <p className="max-w-md text-sm text-muted-foreground">
          If you are signed in and still see GUEST, your account has no role record.
          Sign out and sign in with the Super Admin account, or ask an administrator
          to assign your role in the Master Control Centre.
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/public-impact">
            <Globe className="mr-2 h-4 w-4" /> Public Impact
          </Link>
        </Button>
        <Button onClick={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}

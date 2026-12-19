'use client';

import Link from 'next/link';
import { ShieldX, ArrowLeft, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AccessDenied({
  requiredPermission,
  role,
}: {
  requiredPermission?: string;
  role?: string;
}) {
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
      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link href="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
          </Link>
        </Button>
        <Button asChild>
          <Link href="/">
            <LogIn className="mr-2 h-4 w-4" /> Sign in with another account
          </Link>
        </Button>
      </div>
    </div>
  );
}

'use client';

import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider, useUser } from '@/firebase/client-provider';
import { SidebarProvider } from '@/components/ui/sidebar';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { BottomNav } from '@/components/layout/bottom-nav';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { LanguageProvider } from '@/contexts/language-context';
import { RbacProvider, useRbac } from '@/contexts/rbac-context';
import { permissionForPath } from '@/lib/rbac/navigation';
import { AccessDenied } from '@/components/auth/access-denied';

const inter = Inter({ subsets: ['latin'] });

function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { can, isLoading: rbacLoading, role, isSuspended, accountStatus } = useRbac();

  const isPublicPage = ['/', '/signup', '/public-impact'].includes(pathname);
  const isAuthPage = ['/', '/signup'].includes(pathname);

  // Centralized redirect logic
  useEffect(() => {
    if (isUserLoading) return; // Wait until auth state is confirmed

    // If logged out and on a private page, redirect to login
    if (!user && !isPublicPage) {
      router.push('/');
    }

    // If logged in and on a login/signup page, redirect to dashboard
    // (public informational pages stay reachable while signed in)
    if (user && isAuthPage) {
      router.push('/dashboard');
    }
  }, [isUserLoading, user, isPublicPage, isAuthPage, router, pathname]);

  // Show a global loading spinner while authentication is in progress.
  if (isUserLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // For unauthenticated users on public pages, render the content directly
  if (!user && isPublicPage) {
    return <>{children}</>;
  }

  // For authenticated users, render the full application layout with navigation.
  if (user && !isAuthPage) {
    const requiredPermission = permissionForPath(pathname);
    const content = (() => {
      if (isSuspended) {
        return (
          <AccessDenied
            requiredPermission="account not suspended"
            role={`${role} (${accountStatus})`}
          />
        );
      }
      if (rbacLoading) {
        return (
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        );
      }
      if (requiredPermission && !can(requiredPermission)) {
        return <AccessDenied requiredPermission={requiredPermission} role={role} />;
      }
      return children;
    })();

    return (
      <SidebarProvider>
        <div className="md:grid md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
          <div className="hidden border-r bg-muted/40 md:block">
            <SidebarNav />
          </div>
          <div className="flex flex-col">
            <main className="flex min-h-screen flex-1 flex-col pb-16 md:pb-0">
              {content}
            </main>
          </div>
        </div>
        <BottomNav />
      </SidebarProvider>
    );
  }

  return (
    <div className="flex h-screen w-full items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Achayapathra</title>
        <meta
          name="description"
          content="Building Humanity Through Sharing"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=PT+Sans&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${inter.className}`}>
        <FirebaseClientProvider>
          <RbacProvider>
            <LanguageProvider>
              <AppLayout>{children}</AppLayout>
            </LanguageProvider>
          </RbacProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}

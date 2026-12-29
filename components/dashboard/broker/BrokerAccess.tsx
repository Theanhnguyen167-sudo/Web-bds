'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/context/AppContext';

export function BrokerAccess({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useApp();
  const router = useRouter();
  const allowed = user?.role === 'admin' ||
    (user?.verificationStatus === 'verified' && ['agent','broker','agency','tpkd'].includes(user.role));
  useEffect(() => {
    if (!authReady || allowed) return;
    if (!user) router.replace('/login?redirect=' + encodeURIComponent(location.pathname));
    else router.replace('/dashboard');
  }, [authReady, user, allowed, router]);
  if (!authReady || !allowed) return null;
  return <>{children}</>;
}

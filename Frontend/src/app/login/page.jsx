'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import FyvoraLoader from '@/components/loaders/FyvoraLoader';
import { useFyvora } from '@/context/FyvoraContext';

function LoginPageRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams?.get('mode') === 'signup' ? 'signup' : 'login';
  const rawRedirect = searchParams?.get('redirect') || '';

  const { openLoginPage } = useFyvora();

  useEffect(() => {
    const safeTarget =
      rawRedirect.startsWith('/') &&
      !rawRedirect.startsWith('//') &&
      !rawRedirect.startsWith('/login')
        ? rawRedirect
        : '/';
    openLoginPage(modeParam, safeTarget === '/' ? null : safeTarget);
    router.replace(safeTarget);
    // Run once when arriving at legacy /login route
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <FyvoraLoader fullScreen />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FyvoraLoader fullScreen />}>
      <LoginPageRedirectContent />
    </Suspense>
  );
}

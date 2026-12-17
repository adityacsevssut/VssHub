'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AuthView from '@/components/account/AuthView';
import FyvoraLoader from '@/components/loaders/FyvoraLoader';
import { useFyvora } from '@/context/FyvoraContext';

function LoginPageContent() {
  const searchParams = useSearchParams();
  const modeParam = searchParams?.get('mode') === 'signup' ? 'signup' : 'login';

  const {
    authError,
    setAuthError,
    authForm,
    setAuthForm,
    handleAuthSubmit,
    handleGoogleDirectLogin,
    previousPath,
    goBack,
  } = useFyvora();
  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  const [authMode, setAuthMode] = useState(modeParam);

  useEffect(() => {
    setAuthMode(modeParam);
    setAuthError('');
  }, [modeParam, setAuthError]);

  return (
    <AuthView
      authMode={authMode}
      setAuthMode={setAuthMode}
      authError={authError}
      setAuthError={setAuthError}
      authForm={authForm}
      setAuthForm={setAuthForm}
      handleAuthSubmit={(e) => handleAuthSubmit(e, authMode)}
      handleGoogleDirectLogin={handleGoogleDirectLogin}
      goHome={() => goBack('/')}
      backLabel={backLabel}
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FyvoraLoader fullScreen />}>
      <LoginPageContent />
    </Suspense>
  );
}

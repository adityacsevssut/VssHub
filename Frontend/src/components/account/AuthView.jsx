'use client';

import React from 'react';
import AuthModal from '@/components/modals/AuthModal';

export default function AuthView({
  authMode,
  setAuthMode,
  authError,
  setAuthError,
  authForm,
  setAuthForm,
  handleAuthSubmit,
  handleGoogleDirectLogin,
  goHome,
}) {
  return (
    <AuthModal
      isOpen
      authMode={authMode}
      setAuthMode={setAuthMode}
      authError={authError}
      setAuthError={setAuthError}
      authForm={authForm}
      setAuthForm={setAuthForm}
      onClose={() => goHome?.()}
      onSubmit={handleAuthSubmit}
      onGoogleLogin={handleGoogleDirectLogin}
    />
  );
}

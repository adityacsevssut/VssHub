'use client';

import React from 'react';
import AuthModal from '@/components/modals/AuthModal';

export default function AuthView({
  authForm,
  setAuthForm,
  isBusy,
  handleAuthSubmit,
  handleGoogleDirectLogin,
  handleRequestResetOtp,
  handleVerifyResetOtp,
  handleConfirmResetPassword,
  goHome,
}) {
  return (
    <AuthModal
      isOpen
      authForm={authForm}
      setAuthForm={setAuthForm}
      isBusy={isBusy}
      onClose={() => goHome?.()}
      onSubmit={handleAuthSubmit}
      onGoogleLogin={handleGoogleDirectLogin}
      onRequestResetOtp={handleRequestResetOtp}
      onVerifyResetOtp={handleVerifyResetOtp}
      onConfirmResetPassword={handleConfirmResetPassword}
    />
  );
}

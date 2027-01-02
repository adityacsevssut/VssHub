'use client';

import React, { useEffect, useState } from 'react';
import PasswordStrengthMeter from '@/components/common/PasswordStrengthMeter';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';

const fieldLabelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';
const inputBoxClass =
  'w-full py-2.5 rounded-xl border border-[#cfe2df] bg-[#fafdfd] hover:border-[#a8d4cf] focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 transition-all';
const glassInputBoxClass =
  'w-full py-2.5 rounded-xl border border-white/60 bg-white/35 hover:bg-white/50 focus:bg-white/75 text-sm font-medium text-slate-900 placeholder:text-slate-600 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/20 transition-all';

function GoogleLogoIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function AuthModal({
  isOpen,
  transparent = false,
  authForm,
  setAuthForm,
  isBusy = false,
  onClose,
  onSubmit,
  onGoogleLogin,
  onRequestResetOtp,
  onVerifyResetOtp,
  onConfirmResetPassword,
}) {
  // 'choose_type' | 'login' | 'forgot_email' | 'forgot_otp' | 'forgot_reset'
  const [step, setStep] = useState('choose_type');
  const [selectedAccountType, setSelectedAccountType] = useState(null); // 'student' | 'user'
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setStep('choose_type');
      setSelectedAccountType(null);
      setShowPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setOtpInput('');
      setResetToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setResendCooldown(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const openForgotFlow = () => {
    setResetEmail(authForm.email || '');
    setOtpInput('');
    setResetToken('');
    setNewPassword('');
    setConfirmNewPassword('');
    setStep('forgot_email');
  };

  const backToLogin = () => {
    setStep('login');
    setShowPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setOtpInput('');
    setResetToken('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleRequestOtpSubmit = async (e) => {
    e.preventDefault();
    if (!onRequestResetOtp) return;
    const result = await onRequestResetOtp(resetEmail);
    if (result?.ok) {
      setResendCooldown(Number(result.resendCooldownSeconds) || 60);
      setOtpInput('');
      setStep('forgot_otp');
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || !onRequestResetOtp) return;
    const result = await onRequestResetOtp(resetEmail);
    if (result?.ok) {
      setResendCooldown(Number(result.resendCooldownSeconds) || 60);
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    if (!onVerifyResetOtp) return;
    const result = await onVerifyResetOtp(resetEmail, otpInput);
    if (result?.ok && result.resetToken) {
      setResetToken(result.resetToken);
      setStep('forgot_reset');
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!onConfirmResetPassword) return;
    const ok = await onConfirmResetPassword({
      email: resetEmail,
      resetToken,
      newPassword,
      confirmPassword: confirmNewPassword,
    });
    if (ok) {
      setAuthForm((prev) => ({
        ...prev,
        email: resetEmail.trim(),
        password: '',
      }));
      backToLogin();
    }
  };

  const headerTitle =
    step === 'choose_type'
      ? 'Continue to FYVORA'
      : step === 'login'
        ? selectedAccountType === 'student'
          ? 'Student Login'
          : selectedAccountType === 'user'
            ? 'User Login'
            : 'Welcome to FYVORA'
        : step === 'forgot_email'
          ? 'Forgot Password'
          : step === 'forgot_otp'
            ? 'Enter Email OTP'
            : 'Set New Password';

  const activeInputClass = transparent ? glassInputBoxClass : inputBoxClass;
  const activeLabelClass = transparent
    ? 'block text-xs font-semibold text-slate-900 mb-1.5'
    : fieldLabelClass;
  const activeHintClass = transparent
    ? 'text-xs text-slate-800 leading-relaxed'
    : 'text-xs text-slate-500 leading-relaxed';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fyvora-auth-modal-title"
      className="fixed inset-0 z-[65] flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        className={`fixed inset-0 transition-colors ${
          transparent
            ? 'bg-slate-900/10'
            : 'bg-slate-900/45 backdrop-blur-[2px]'
        }`}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full max-w-[430px] max-h-[92vh] overflow-y-auto thin-scrollbar rounded-2xl transition-all ${
          transparent
            ? 'bg-white/15 backdrop-blur-[4px] border border-white/50 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.35)]'
            : 'bg-white border border-[#dceae8] shadow-[0_24px_60px_-18px_rgba(15,23,42,0.3)]'
        }`}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#2f7572] via-[#5cbdb9] to-[#fbe3e8]" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className={`absolute top-4 right-4 p-1.5 rounded-full transition-colors cursor-pointer z-10 ${
            transparent
              ? 'text-slate-900 hover:text-[#2f7572] hover:bg-white/45'
              : 'text-slate-400 hover:text-[#2f7572] hover:bg-[#ebf6f5]'
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className={`px-6 sm:px-8 pt-6 pb-4 text-center border-b ${
            transparent
              ? 'bg-transparent border-white/35'
              : 'bg-[#fafdfd] border-[#edf4f3]'
          }`}
        >
          <div className="inline-flex items-center justify-center gap-2.5">
            <img
              src="/images/brand/fyvora-logo-transparent.png"
              alt="FYVORA"
              className="h-8 w-auto object-contain"
            />
            <span className="text-xl sm:text-2xl font-bold uppercase tracking-[0.2em] text-[#2f7572]">
              FYVORA
            </span>
          </div>

          <h2
            id="fyvora-auth-modal-title"
            className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 mt-2.5"
          >
            {headerTitle}
          </h2>
        </div>

        <div className="p-6 sm:p-7">
          {step === 'choose_type' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAccountType('student');
                    setStep('login');
                  }}
                  className={`group rounded-2xl border p-5 sm:p-6 flex flex-col items-center justify-center gap-3.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)] ${
                    transparent
                      ? 'bg-white/75 hover:bg-white/95 border-white/80 hover:border-[#2f7572]'
                      : 'bg-white hover:bg-[#f7fbfa] border-[#e2ecea] hover:border-[#2f7572]'
                  }`}
                >
                  <span className="w-14 h-14 rounded-full bg-[#ebf6f5] border border-[#cfe5e2] text-[#2f7572] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <GraduationCap className="w-7 h-7" strokeWidth={1.9} />
                  </span>
                  <div className="text-center">
                    <span className="block text-sm sm:text-base font-bold text-slate-900">
                      Student
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5 leading-tight">
                      College ID &amp; campus
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedAccountType('user');
                    setStep('login');
                  }}
                  className={`group rounded-2xl border p-5 sm:p-6 flex flex-col items-center justify-center gap-3.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.16)] ${
                    transparent
                      ? 'bg-white/75 hover:bg-white/95 border-white/80 hover:border-amber-500'
                      : 'bg-white hover:bg-[#fffaf5] border-[#e2ecea] hover:border-amber-400'
                  }`}
                >
                  <span className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <User className="w-7 h-7" strokeWidth={1.9} />
                  </span>
                  <div className="text-center">
                    <span className="block text-sm sm:text-base font-bold text-slate-900">
                      User
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5 leading-tight">
                      Open to everyone
                    </span>
                  </div>
                </button>
              </div>

              <p
                className={`text-center text-[11px] sm:text-xs leading-relaxed ${
                  transparent
                    ? 'text-slate-900 font-medium [text-shadow:0_1px_2px_rgba(255,255,255,0.7)]'
                    : 'text-slate-500'
                }`}
              >
                Choose how you&apos;d like to sign in. Both Student and User accounts can shop, hire freelancers, or apply to freelance after ID verification.
              </p>
            </div>
          )}

          {step === 'login' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setStep('choose_type')}
                  className={`inline-flex items-center gap-1 text-xs font-semibold hover:text-[#2f7572] transition-colors cursor-pointer ${
                    transparent ? 'text-slate-900' : 'text-slate-600'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change</span>
                </button>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    selectedAccountType === 'user'
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-[#ebf6f5] border-[#cfe5e2] text-[#2f7572]'
                  }`}
                >
                  {selectedAccountType === 'user' ? (
                    <User className="w-3 h-3" />
                  ) : (
                    <GraduationCap className="w-3 h-3" />
                  )}
                  <span>
                    {selectedAccountType === 'user' ? 'User Account' : 'Student Account'}
                  </span>
                </span>
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onGoogleLogin?.(selectedAccountType)}
                className={`w-full py-2.5 px-4 rounded-full border text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                  transparent
                    ? 'border-white/70 hover:border-[#2f7572] bg-white/75 hover:bg-white/95 backdrop-blur-sm'
                    : 'border-[#cde4e1] hover:border-[#2f7572] bg-white hover:bg-[#fafdfd]'
                }`}
              >
                {isBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#2f7572]" />
                ) : (
                  <GoogleLogoIcon />
                )}
                <span>Login with Google</span>
              </button>

              <div className="relative flex items-center justify-center py-0.5">
                <span
                  className={`border-t w-full ${
                    transparent ? 'border-white/50' : 'border-[#e5eeee]'
                  }`}
                />
                <span
                  className={`px-3 text-[11px] uppercase tracking-wider ${
                    transparent
                      ? 'bg-transparent text-slate-700 font-semibold'
                      : 'bg-white text-slate-400'
                  }`}
                >
                  or
                </span>
                <span
                  className={`border-t w-full ${
                    transparent ? 'border-white/50' : 'border-[#e5eeee]'
                  }`}
                />
              </div>

              <form
                onSubmit={(e) => onSubmit?.(e, selectedAccountType)}
                className="space-y-4"
              >
                <div>
                  <label className={activeLabelClass}>Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={authForm.email}
                      onChange={(e) =>
                        setAuthForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="you@gmail.com"
                      className={`${activeInputClass} pl-10 pr-3.5`}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className={`block text-xs font-semibold ${
                        transparent ? 'text-slate-900' : 'text-slate-700'
                      }`}
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={openForgotFlow}
                      className="text-xs font-semibold text-[#2f7572] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={authForm.password}
                      onChange={(e) =>
                        setAuthForm((p) => ({ ...p, password: e.target.value }))
                      }
                      placeholder="Enter password"
                      className={`${activeInputClass} pl-10 pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Sign In</span>
                </button>
              </form>

              <p
                className={`pt-4 border-t text-center text-xs leading-relaxed ${
                  transparent
                    ? 'border-white/35 text-slate-900 font-medium [text-shadow:0_1px_2px_rgba(255,255,255,0.7)]'
                    : 'border-[#eef5f4] text-slate-500'
                }`}
              >
                New to FYVORA? Click <span className="font-semibold text-[#2f7572]">Login with Google</span> to continue immediately.
              </p>
            </div>
          )}

          {step === 'forgot_email' && (
            <form onSubmit={handleRequestOtpSubmit} className="space-y-4">
              <p className={activeHintClass}>
                Enter your Google-registered email address. We&apos;ll send a 6-digit OTP to set or reset your password.
              </p>

              <div>
                <label className={activeLabelClass}>Registered Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className={`${activeInputClass} pl-10 pr-3.5`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send OTP</span>
              </button>

              <button
                type="button"
                onClick={backToLogin}
                className={`w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold hover:text-[#2f7572] transition-colors pt-1 cursor-pointer ${
                  transparent ? 'text-slate-800' : 'text-slate-600'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Login</span>
              </button>
            </form>
          )}

          {step === 'forgot_otp' && (
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <p className={activeHintClass}>
                Enter the 6-digit code sent to{' '}
                <span className="font-semibold text-slate-900">{resetEmail}</span>.
              </p>

              <div>
                <label className={activeLabelClass}>6-Digit OTP</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) =>
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    className={`${activeInputClass} pl-10 pr-4 text-center tracking-[0.45em] font-semibold`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy || otpInput.length !== 6}
                className="w-full py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verify OTP</span>
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={backToLogin}
                  className={`inline-flex items-center gap-1 font-semibold hover:text-[#2f7572] transition-colors cursor-pointer ${
                    transparent ? 'text-slate-800' : 'text-slate-600'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy || resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="font-semibold text-[#2f7572] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 'forgot_reset' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <p className={activeHintClass}>
                Choose a strong password (at least 8 characters) for{' '}
                <span className="font-semibold text-slate-900">{resetEmail}</span>.
              </p>

              <div>
                <label className={activeLabelClass}>New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className={`${activeInputClass} pl-10 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <PasswordStrengthMeter password={newPassword} />
              </div>

              <div>
                <label className={activeLabelClass}>Confirm New Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#2f7572] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`${activeInputClass} pl-10 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Reset Password</span>
              </button>

              <button
                type="button"
                onClick={backToLogin}
                className={`w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold hover:text-[#2f7572] transition-colors pt-1 cursor-pointer ${
                  transparent ? 'text-slate-800' : 'text-slate-600'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Login</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

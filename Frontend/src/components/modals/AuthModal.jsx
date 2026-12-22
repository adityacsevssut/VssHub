'use client';

import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';

const fieldLabelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';
const inputBoxClass =
  'w-full py-2.5 rounded-xl border border-[#cfe2df] bg-[#fafdfd] hover:border-[#a8d4cf] focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 transition-all';

export default function AuthModal({
  isOpen,
  authMode,
  setAuthMode,
  authError,
  setAuthError,
  authForm,
  setAuthForm,
  onClose,
  onSubmit,
  onGoogleLogin,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!isOpen) return null;

  const switchMode = (nextMode) => {
    setAuthMode(nextMode);
    setAuthError('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fyvora-auth-modal-title"
      className="fixed inset-0 z-[65] flex items-center justify-center p-4"
    >
      {/* Dimmed Blur Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Classic Elevated Pop-up Card */}
      <div className="relative z-10 w-full max-w-[430px] max-h-[92vh] overflow-y-auto thin-scrollbar rounded-2xl bg-white border border-[#dceae8] shadow-[0_24px_60px_-18px_rgba(15,23,42,0.3)]">
        {/* Signature Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#2f7572] via-[#5cbdb9] to-[#fbe3e8]" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Classic Branded FYVORA Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 bg-[#fafdfd] border-b border-[#edf4f3] text-center">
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
            {authMode === 'login' ? 'Welcome Back' : 'Create Your Account'}
          </h2>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-7">
          {/* Classic Underline Mode Switcher */}
          <div className="grid grid-cols-2 border-b border-[#e5eeee] mb-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px cursor-pointer ${
                authMode === 'login'
                  ? 'border-[#2f7572] text-[#2f7572]'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px cursor-pointer ${
                authMode === 'signup'
                  ? 'border-[#2f7572] text-[#2f7572]'
                  : 'border-transparent text-slate-400 hover:text-slate-700'
              }`}
            >
              Sign Up
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50/80 text-xs font-medium text-rose-700 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={fieldLabelClass}>First Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5cbdb9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={authForm.firstName}
                      onChange={(e) =>
                        setAuthForm((p) => ({
                          ...p,
                          firstName: e.target.value,
                        }))
                      }
                      placeholder="First name"
                      className={`${inputBoxClass} pl-9 pr-3`}
                    />
                  </div>
                </div>
                <div>
                  <label className={fieldLabelClass}>Last Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5cbdb9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={authForm.lastName}
                      onChange={(e) =>
                        setAuthForm((p) => ({
                          ...p,
                          lastName: e.target.value,
                        }))
                      }
                      placeholder="Last name"
                      className={`${inputBoxClass} pl-9 pr-3`}
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className={fieldLabelClass}>Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5cbdb9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="you@university.edu"
                  className={`${inputBoxClass} pl-10 pr-3.5`}
                />
              </div>
            </div>

            <div>
              <label className={fieldLabelClass}>
                {authMode === 'signup' ? 'Create Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5cbdb9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm((p) => ({ ...p, password: e.target.value }))
                  }
                  placeholder="Enter password"
                  className={`${inputBoxClass} pl-10 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authMode === 'signup' && (
              <div>
                <label className={fieldLabelClass}>Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5cbdb9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={authForm.confirmPassword}
                    onChange={(e) =>
                      setAuthForm((p) => ({
                        ...p,
                        confirmPassword: e.target.value,
                      }))
                    }
                    placeholder="Re-enter password"
                    className={`${inputBoxClass} pl-10 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full mt-2 py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide transition-colors shadow-sm cursor-pointer"
            >
              {authMode === 'login' ? 'Sign In' : 'Sign Up'}
            </button>

            {authMode === 'login' && (
              <>
                <div className="relative flex items-center justify-center py-0.5">
                  <span className="border-t border-[#e5eeee] w-full" />
                  <span className="px-3 bg-white text-[11px] uppercase tracking-wider text-slate-400">
                    or
                  </span>
                  <span className="border-t border-[#e5eeee] w-full" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleLogin}
                  className="w-full py-2.5 px-4 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white hover:bg-[#fafdfd] text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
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
                  <span>Login with Google</span>
                </button>
              </>
            )}
          </form>

          <div className="mt-5 pt-4 border-t border-[#eef5f4] text-center text-xs text-slate-500">
            {authMode === 'login' ? (
              <>
                New to Fyvora?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#2f7572] hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[#2f7572] hover:underline cursor-pointer"
                >
                  Login
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

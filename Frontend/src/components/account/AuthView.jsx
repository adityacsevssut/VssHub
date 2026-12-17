'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import BackButton from '@/components/common/BackButton';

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
  backLabel = 'Back to Home',
}) {
  return (
    <main className="flex-1 py-8 sm:py-12 px-4 bg-[#fafdfd] flex items-center justify-center">
      <div className="w-full max-w-[420px]">
        <BackButton onClick={() => goHome()} label={backLabel} variant="box" className="mb-5" />

        <div className="bg-white border border-[#dceae8] rounded-xl shadow-[0_14px_40px_-20px_rgba(47,117,114,0.18)] overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-[#2f7572] via-[#5cbdb9] to-[#fbe3e8]" />

          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5cbdb9]">
                Fyvora
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-[#2f7572] mt-1">
                {authMode === 'login' ? 'Sign In' : 'Sign Up'}
              </h1>
            </div>

            {/* Classic Underline Mode Switch */}
            <div className="grid grid-cols-2 border-b border-[#e5eeee] mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px ${
                  authMode === 'login'
                    ? 'border-[#2f7572] text-[#2f7572]'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthError('');
                }}
                className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px ${
                  authMode === 'signup'
                    ? 'border-[#2f7572] text-[#2f7572]'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                Sign Up
              </button>
            </div>

            {authError && (
              <div className="mb-4 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50/70 text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-5">
              {authMode === 'signup' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      First Name
                    </label>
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
                      className="w-full px-0 py-2 bg-transparent border-0 border-b border-[#d5e5e3] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                      Last Name
                    </label>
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
                      className="w-full px-0 py-2 bg-transparent border-0 border-b border-[#d5e5e3] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) =>
                    setAuthForm((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="you@university.edu"
                  className="w-full px-0 py-2 bg-transparent border-0 border-b border-[#d5e5e3] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  {authMode === 'signup' ? 'Enter Password' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm((p) => ({ ...p, password: e.target.value }))
                  }
                  placeholder="••••••••"
                  className="w-full px-0 py-2 bg-transparent border-0 border-b border-[#d5e5e3] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] transition-colors"
                />
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={authForm.confirmPassword}
                    onChange={(e) =>
                      setAuthForm((p) => ({
                        ...p,
                        confirmPassword: e.target.value,
                      }))
                    }
                    placeholder="••••••••"
                    className="w-full px-0 py-2 bg-transparent border-0 border-b border-[#d5e5e3] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] transition-colors"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-2 py-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold tracking-wide transition-colors"
              >
                {authMode === 'login' ? 'Sign In' : 'Sign Up'}
              </button>

              {authMode === 'login' && (
                <>
                  <div className="relative flex items-center justify-center py-1">
                    <span className="border-t border-[#e5eeee] w-full" />
                    <span className="px-3 bg-white text-[11px] uppercase tracking-wider text-slate-400">
                      or
                    </span>
                    <span className="border-t border-[#e5eeee] w-full" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleDirectLogin}
                    className="w-full py-2.5 px-4 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white hover:bg-[#fafdfd] text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors"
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

            <div className="mt-6 pt-4 border-t border-[#eef5f4] text-center text-xs text-slate-500">
              {authMode === 'login' ? (
                <>
                  New to Fyvora?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthError('');
                    }}
                    className="font-semibold text-[#2f7572] hover:underline"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError('');
                    }}
                    className="font-semibold text-[#2f7572] hover:underline"
                  >
                    Login
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import PasswordStrengthMeter from '@/components/common/PasswordStrengthMeter';

const labelClass = 'block text-xs font-semibold text-slate-700 mb-1.5';
const inputClass =
  'w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#d5e3e1] bg-white hover:border-[#b7d1cd] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2f7572] focus:ring-2 focus:ring-[#2f7572]/10 transition-colors';

export default function SetPasswordModal({
  isOpen,
  userEmail,
  isBusy = false,
  onSkip,
  onSubmit,
}) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setNewPassword('');
      setConfirmPassword('');
      setShowNew(false);
      setShowConfirm(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onSubmit) return;
    await onSubmit({ newPassword, confirmPassword });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fyvora-set-password-title"
      className="fixed inset-0 z-[66] flex items-center justify-center p-4"
    >
      <div
        onClick={onSkip}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1.5px]"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[420px] rounded-xl bg-white border border-[#dceae8] shadow-[0_20px_50px_-20px_rgba(15,23,42,0.3)] overflow-hidden">
        <button
          type="button"
          onClick={onSkip}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Minimal Classic Header */}
        <div className="px-7 pt-7 pb-5 border-b border-[#edf3f2]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2f7572]">
            FYVORA
          </p>
          <h2
            id="fyvora-set-password-title"
            className="mt-2 text-xl font-semibold tracking-tight text-slate-900"
          >
            Set a Password
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
            Create a password for{' '}
            <span className="text-slate-800 font-medium break-all">
              {userEmail || 'your account'}
            </span>{' '}
            so you can also sign in with email anytime.
          </p>
        </div>

        {/* Classic Clean Form */}
        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-4">
          <div>
            <label htmlFor="fyvora-initial-pw" className={labelClass}>
              New Password
            </label>
            <div className="relative">
              <input
                id="fyvora-initial-pw"
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                {showNew ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <div>
            <label htmlFor="fyvora-initial-pw-confirm" className={labelClass}>
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="fyvora-initial-pw-confirm"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={
                  showConfirm ? 'Hide confirm password' : 'Show confirm password'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Forgot it later? Use <span className="font-medium text-slate-700">Forgot Password</span> on the login screen to reset with email OTP.
          </p>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={isBusy}
              className="w-full py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Password</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={onSkip}
              className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              Skip for now
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

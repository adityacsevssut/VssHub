'use client';

import React from 'react';

function evaluatePasswordStrength(password = '') {
  const value = String(password || '');
  const len = value.length;

  if (len === 0) return null;

  if (len < 5) {
    return {
      level: 1,
      label: 'Weak — Danger',
      hint: `${8 - len} more characters required`,
      barClass: 'bg-rose-500',
      textClass: 'text-rose-600',
    };
  }

  if (len < 8) {
    const remaining = 8 - len;
    return {
      level: 2,
      label: 'Fair — Almost there',
      hint: `${remaining} more ${remaining === 1 ? 'character' : 'characters'} required`,
      barClass: 'bg-amber-400',
      textClass: 'text-amber-600',
    };
  }

  const hasLetter = /[a-zA-Z]/.test(value);
  const hasNumber = /\d/.test(value);
  const hasSymbol = /[^a-zA-Z0-9]/.test(value);
  const isExtraStrong = hasLetter && (hasNumber || hasSymbol);

  return {
    level: 3,
    label: isExtraStrong ? 'Strong' : 'Good — Minimum met',
    hint: isExtraStrong
      ? 'Meets minimum requirement'
      : 'Minimum 8 characters met (add numbers/symbols for extra strength)',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-600',
  };
}

export default function PasswordStrengthMeter({ password = '' }) {
  const state = evaluatePasswordStrength(password);
  if (!state) return null;

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((segment) => (
          <span
            key={segment}
            className={`h-1.5 rounded-full transition-colors duration-200 ${
              segment <= state.level ? state.barClass : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className={`font-semibold ${state.textClass}`}>{state.label}</span>
        <span className="text-slate-500">{state.hint}</span>
      </div>
    </div>
  );
}

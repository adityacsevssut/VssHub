import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function BackButton({
  onClick,
  label = 'Back to Home',
  variant = 'pill',
  className = '',
}) {
  const variantClasses =
    variant === 'box'
      ? 'rounded-lg border-[#cfe2df] hover:border-[#2f7572] hover:bg-[#ebf6f5]/50 shadow-sm'
      : 'rounded-full border-[#d6e8e5] hover:border-[#5cbdb9]';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2 bg-white border text-xs sm:text-sm font-semibold text-[#2f7572] transition-colors cursor-pointer ${variantClasses} ${className}`}
    >
      <ArrowLeft className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );
}

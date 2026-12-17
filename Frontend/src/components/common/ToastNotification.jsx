import React from 'react';
import { Check } from 'lucide-react';

export default function ToastNotification({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] w-max max-w-[92vw] sm:max-w-lg px-4 py-2.5 rounded-2xl sm:rounded-full bg-[#2f7572] text-white text-xs sm:text-sm font-medium shadow-lg flex items-center gap-2"
    >
      <Check className="w-4 h-4 text-[#fbe3e8] shrink-0" />
      <span className="leading-snug">{message}</span>
    </div>
  );
}

'use client';

import React from 'react';
import { BadgeCheck, OctagonAlert, X } from 'lucide-react';

const WARNING_PATTERN =
  /please|first|before|invalid|wrong|can't|cannot|already|blocked|required|not yet|try code/i;

export default function ToastNotification({
  message,
  onClose,
  durationMs = 3200,
}) {
  if (!message) return null;

  const isWarning = WARNING_PATTERN.test(String(message));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fyvora-toast-enter fixed top-3 right-3 sm:top-5 sm:right-6 z-[80] w-fit max-w-[calc(100vw-1.5rem)] sm:min-w-[320px] sm:max-w-[420px] rounded-md bg-white border border-[#cfe3e0] shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)] overflow-hidden"
    >
      <div className="px-3.5 py-2.5 sm:px-4 sm:py-3.5 pr-2.5 sm:pr-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {isWarning ? (
            <OctagonAlert
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#2f7572] shrink-0"
              strokeWidth={2}
            />
          ) : (
            <BadgeCheck
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#2f7572] shrink-0"
              strokeWidth={2}
            />
          )}
          <span className="text-xs sm:text-sm font-medium text-[#2f7572] leading-snug break-words">
            {message}
          </span>
        </div>

        {typeof onClose === 'function' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification"
            className="p-1 rounded text-[#2f7572]/70 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Animated Bottom Progress Bar */}
      <div className="h-[3px] w-full bg-[#e5eeee]">
        <div
          className="fyvora-toast-progress h-full bg-[#2f7572]"
          style={{ animationDuration: `${durationMs}ms` }}
        />
      </div>
    </div>
  );
}

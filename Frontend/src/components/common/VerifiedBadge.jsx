'use client';

import React from 'react';

/**
 * Crisp green rounded-block verification tick badge.
 * Uses `1em` by default so it matches the exact font size of the adjacent Name.
 */
export default function VerifiedBadge({
  size = 'em',
  title = 'Verified by Campus Student Ambassador',
  className = '',
}) {
  const sizeClass =
    size === 'lg'
      ? 'w-6 h-6'
      : size === 'md'
        ? 'w-5 h-5'
        : size === 'sm'
          ? 'w-4 h-4'
          : size === 'xs'
            ? 'w-3.5 h-3.5'
            : 'w-[1em] h-[1em]';

  return (
    <span
      role="img"
      aria-label={title}
      title={title}
      className={`inline-flex items-center justify-center shrink-0 align-middle ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Crisp rounded green block (LinkedIn-style verification check) */}
        <rect
          x="1.5"
          y="1.5"
          width="21"
          height="21"
          rx="6"
          fill="#059669"
        />
        <path
          d="M7.2 12.3l3.1 3.1 6.5-6.6"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

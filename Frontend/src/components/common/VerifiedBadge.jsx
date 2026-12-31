'use client';

import React from 'react';

/**
 * 16-point scalloped verification seal: white background, green border, green tick.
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
        {/* 16-point starburst seal: white bg + crisp green border */}
        <path
          d="M12.00,1.50L13.74,3.27L16.02,2.30L16.94,4.60L19.42,4.58L19.40,7.06L21.70,7.98L20.73,10.26L22.50,12.00L20.73,13.74L21.70,16.02L19.40,16.94L19.42,19.42L16.94,19.40L16.02,21.70L13.74,20.73L12.00,22.50L10.26,20.73L7.98,21.70L7.06,19.40L4.58,19.42L4.60,16.94L2.30,16.02L3.27,13.74L1.50,12.00L3.27,10.26L2.30,7.98L4.60,7.06L4.58,4.58L7.06,4.60L7.98,2.30L10.26,3.27Z"
          fill="#ffffff"
          stroke="#059669"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Crisp bold green tick */}
        <path
          d="M7.6 12.2l2.9 2.9 5.9-6.0"
          stroke="#059669"
          strokeWidth="2.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

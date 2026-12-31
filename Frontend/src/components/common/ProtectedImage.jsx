'use client';

import React from 'react';

/** Image wrapper with right-click & drag shield to prevent casual direct-save downloads. */
export default function ProtectedImage({
  src,
  alt,
  className = '',
  shieldZIndexClass = 'z-[2]',
  loading = 'lazy',
  decoding = 'async',
}) {
  return (
    <span className="relative block w-full h-full">
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        className={`pointer-events-none select-none ${className}`}
      />
      <span
        aria-hidden="true"
        onContextMenu={(e) => e.preventDefault()}
        className={`absolute inset-0 block ${shieldZIndexClass}`}
      />
    </span>
  );
}

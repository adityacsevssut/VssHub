'use client';

import React from 'react';

/** 4-ring 3D orbital loading indicator styled with Fyvora teal & blush colors. */
export default function FyvoraLoader({
  label = 'loading',
  fullScreen = false,
  className = '',
}) {
  const loaderMarkup = (
    <div
      className={`fyvora-loader-page ${className}`}
      role="status"
      aria-live="polite"
      aria-label={label || 'loading'}
    >
      <div className="fyvora-loader-container">
        <div className="fyvora-loader-ring" aria-hidden="true" />
        <div className="fyvora-loader-ring" aria-hidden="true" />
        <div className="fyvora-loader-ring" aria-hidden="true" />
        <div className="fyvora-loader-ring" aria-hidden="true" />
        <span className="fyvora-loader-label">{label}</span>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[100] bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center px-4">
        {loaderMarkup}
      </div>
    );
  }

  return loaderMarkup;
}

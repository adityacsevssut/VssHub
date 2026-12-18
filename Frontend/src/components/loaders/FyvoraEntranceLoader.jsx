'use client';

import React from 'react';

/** Full-screen brand entrance splash shown strictly on initial website entry. */
export default function FyvoraEntranceLoader({ isExiting = false }) {
  return (
    <div
      data-fyvora-entrance-loader="true"
      aria-label="Welcome to Fyvora"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 select-none transition-opacity duration-300 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, #ffffff 0%, #f6fbfb 42%, #e9f6f5 78%, #f8eaee 100%)',
      }}
    >
      <div className="flex flex-col items-center text-center fyvora-entrance-reveal">
        <img
          src="/images/brand/fyvora-logo-transparent.png"
          alt="FYVORA"
          draggable={false}
          className="w-36 sm:w-44 h-auto object-contain select-none protected-media drop-shadow-[0_12px_24px_rgba(47,117,114,0.12)]"
          onContextMenu={(e) => e.preventDefault()}
        />
        <p className="mt-5 max-w-md text-center text-[13px] sm:text-[15px] tracking-normal text-slate-600 font-medium leading-relaxed">
          Connecting <span className="font-bold text-[#2f7572]">College Students</span> Across Campuses Through{' '}
          <span className="font-bold text-[#2f7572]">Skills &amp; Opportunities.</span>
        </p>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import LiveSearchBar from '@/components/common/LiveSearchBar';

export default function HeroSection() {
  return (
    <section className="relative w-full h-screen supports-[height:100svh]:h-[100svh] min-h-[580px] overflow-x-clip bg-[#ebf6f5]">
      <picture className="block w-full h-full overflow-hidden">
        <source
          media="(min-width: 768px)"
          srcSet="/images/banners/hero-desktop.jpg"
        />
        <img
          src="/images/banners/hero-mobile.jpg"
          alt="University Campus Workspace"
          className="w-full h-full object-cover object-center brightness-95 saturate-[1.04]"
        />
      </picture>
      {/* Soft top fade so transparent navbar links remain crisp */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/75 via-white/30 to-transparent pointer-events-none" />
      {/* Soft bottom fade for clean transition into categories */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/20 via-black/5 to-transparent pointer-events-none" />

      {/* Anchored Dynamic Live Search Bar */}
      <div className="absolute inset-x-0 bottom-7 sm:bottom-10 px-4 flex justify-center z-20">
        <LiveSearchBar
          placeholder="Search coding kits, resumes, PPTs..."
          className="w-full max-w-xl"
        />
      </div>
    </section>
  );
}

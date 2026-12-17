'use client';

import React from 'react';
import { Search } from 'lucide-react';

export default function HeroSection({ heroQuery, setHeroQuery, onSubmit }) {
  return (
    <section className="relative w-full h-screen supports-[height:100svh]:h-[100svh] min-h-[580px] overflow-hidden bg-[#ebf6f5]">
      <picture className="block w-full h-full">
        <source media="(min-width: 768px)" srcSet="/images/banners/hero-desktop.jpg" />
        <img
          src="/images/banners/hero-mobile.jpg"
          alt="University Campus Workspace"
          className="w-full h-full object-cover object-center"
        />
      </picture>
      {/* Soft top fade so transparent navbar links remain crisp */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/80 via-white/35 to-transparent pointer-events-none" />
      {/* Soft bottom fade for clean transition into categories */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/20 via-black/5 to-transparent pointer-events-none" />

      {/* Anchored Pill Search Bar Only (No Headline / Subtitle Text) */}
      <div className="absolute inset-x-0 bottom-7 sm:bottom-10 px-4 flex justify-center">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-xl bg-white/95 backdrop-blur-md border border-[#e5eeee] rounded-full p-1.5 pl-4 sm:pl-5 shadow-md flex items-center gap-2"
        >
          <Search className="w-4 h-4 text-[#5cbdb9] shrink-0" />
          <input
            type="text"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder="Search coding kits, resumes, PPTs..."
            className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 px-4 sm:px-6 py-2.5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-xs sm:text-sm font-semibold transition-colors"
          >
            Explore Shop
          </button>
        </form>
      </div>
    </section>
  );
}

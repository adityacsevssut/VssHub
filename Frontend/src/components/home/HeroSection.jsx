'use client';

import React, { useEffect, useRef, useState } from 'react';
import LiveSearchBar from '@/components/common/LiveSearchBar';

export default function HeroSection() {
  const videoRef = useRef(null);
  const [videoSrc, setVideoSrc] = useState(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const mq = window.matchMedia('(min-width: 768px)');
    const applySource = () => {
      const nextSrc = mq.matches
        ? '/videos/hero-desktop-v6.mp4'
        : '/videos/hero-mobile-v8.mp4';
      setVideoSrc((prev) => {
        if (prev !== nextSrc) {
          setVideoReady(false);
        }
        return nextSrc;
      });
    };

    applySource();
    mq.addEventListener?.('change', applySource);
    return () => mq.removeEventListener?.('change', applySource);
  }, []);

  return (
    <section className="relative w-full h-screen supports-[height:100svh]:h-[100svh] min-h-[580px] overflow-x-clip bg-[#ebf6f5]">
      {/* Instant Matching Poster Backdrop (Zero Flash on Load) */}
      <picture className="block w-full h-full overflow-hidden">
        <source
          media="(min-width: 768px)"
          srcSet="/images/banners/hero-poster-desktop.jpg"
        />
        <img
          src="/images/banners/hero-poster-mobile.jpg"
          alt="Fyvora Campus Freelancing & Digital Storefront"
          className="w-full h-full object-cover object-center brightness-[0.80] contrast-[1.03] saturate-[1.04]"
        />
      </picture>

      {/* Dynamic 10-Second Continuous Looping Hero Showcase Video */}
      {videoSrc && (
        <video
          ref={videoRef}
          key={videoSrc}
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center brightness-[0.80] contrast-[1.03] saturate-[1.04] transition-opacity duration-500 pointer-events-none ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Subtle dark tint so foreground cards, navbar & search bar stand out crisply */}
      <div className="absolute inset-0 bg-slate-950/15 pointer-events-none" />
      {/* Soft top fade so transparent navbar links remain crisp */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/60 via-white/20 to-transparent pointer-events-none" />
      {/* Soft bottom fade for clean transition into categories */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/35 via-black/15 to-transparent pointer-events-none" />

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

'use client';

import React, { useState } from 'react';
import { ChevronRight, Lock, MessageSquare, Star } from 'lucide-react';
import { parseHostelInfo, resolveFreelancerPortrait } from '@/utils/freelancer';

export default function FreelancerCard({
  freelancer,
  rank,
  totalFreelancers,
  isFreelancerAccount = false,
  onMessage,
  onBlockedClick,
  onDetails,
  className = '',
}) {
  const initialSrc = resolveFreelancerPortrait(freelancer);
  const [imgSrc, setImgSrc] = useState(initialSrc);

  const displaySrc = freelancer?.avatar || imgSrc || initialSrc;
  const collegeName =
    freelancer?.college || parseHostelInfo(freelancer?.hostel).hall;

  return (
    <div
      onClick={() => onDetails?.(freelancer)}
      className={`group relative aspect-[5/6] w-full overflow-hidden rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-slate-900 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.32)] hover:shadow-[0_22px_44px_-16px_rgba(47,117,114,0.4)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none ${className}`}
    >
      {/* Full-Bleed Portrait Image (height > width) */}
      <img
        src={displaySrc}
        alt={freelancer.name}
        onError={() => {
          if (displaySrc !== '/images/freelancers/aarav-behera.jpg') {
            setImgSrc('/images/freelancers/aarav-behera.jpg');
          }
        }}
        className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
      />

      {/* Top Scrim for Transparent Rank Pill Readability */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/55 via-slate-950/20 to-transparent" />

      {/* Bottom Scrim for Name, Role, College, Rating & Transparent Buttons */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent" />

      {/* Hairline Inner Frame */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />

      {/* Top-Left Transparent Rank Pill */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-center justify-between">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-black/20 backdrop-blur-md border border-white/40 text-white text-[11px] font-bold tracking-wide tabular-nums">
          #{rank}/{totalFreelancers}
        </span>
      </div>

      {/* Bottom Overlay: Name, Transparent Rating Pill, Role, College & 2 Transparent Buttons */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-3.5 space-y-2.5">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] sm:text-base font-bold text-white leading-tight truncate drop-shadow-sm">
              {freelancer.name}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/20 backdrop-blur-md border border-white/40 text-white text-[11px] font-bold tabular-nums shrink-0">
              <Star className="w-3 h-3 fill-[#5cbdb9] text-[#5cbdb9] shrink-0" />
              <span>{Number(freelancer.rating || 5).toFixed(1)}</span>
            </span>
          </div>

          <p className="text-[11px] sm:text-xs font-medium text-white/90 truncate leading-snug">
            {freelancer.role}
          </p>
          <p className="text-[11px] font-medium text-[#9ee0dc] truncate leading-snug">
            {collegeName}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {isFreelancerAccount ? (
            <button
              type="button"
              aria-disabled="true"
              title="Blocked for Freelancer accounts"
              onClick={(e) => {
                e.stopPropagation();
                onBlockedClick?.(freelancer);
              }}
              className="py-1.5 px-2.5 rounded-full border border-white/35 bg-transparent hover:bg-rose-950/35 text-white/90 hover:text-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 backdrop-blur-sm transition-colors cursor-not-allowed"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Blocked</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMessage?.(freelancer);
              }}
              className="py-1.5 px-2.5 rounded-full bg-transparent hover:bg-white/15 backdrop-blur-sm border border-white/50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Message</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDetails?.(freelancer);
            }}
            className="py-1.5 px-2.5 rounded-full bg-transparent hover:bg-[#5cbdb9]/25 backdrop-blur-sm border border-white/50 hover:border-[#9ee0dc] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <span>Details</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-90" />
          </button>
        </div>
      </div>
    </div>
  );
}

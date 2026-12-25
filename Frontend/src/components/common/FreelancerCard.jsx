'use client';

import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  Star,
} from 'lucide-react';
import {
  getFreelancerCustomMeta,
  normalizePortfolioUrl,
  parseHostelInfo,
  resolveFreelancerPortrait,
} from '@/utils/freelancer';

export default function FreelancerCard({
  freelancer,
  rank,
  totalFreelancers,
  isFreelancerAccount = false,
  highlightedSkills = [],
  variant = 'portrait',
  onMessage,
  onBlockedClick,
  onDetails,
  className = '',
}) {
  const initialSrc = resolveFreelancerPortrait(freelancer);
  const [imgSrc, setImgSrc] = useState(initialSrc);

  useEffect(() => {
    setImgSrc(initialSrc);
  }, [initialSrc]);

  const displaySrc = freelancer?.avatar || imgSrc || initialSrc;
  const parsedHostel = parseHostelInfo(freelancer?.hostel);
  const collegeName = freelancer?.college || parsedHostel.hall;
  const lowestCostDigits = String(
    freelancer?.lowestProjectCost ?? freelancer?.price ?? '99'
  ).replace(/\D/g, '');
  const lowestCostLabel = `₹${lowestCostDigits || '99'}`;
  const portfolioUrl = normalizePortfolioUrl(freelancer?.portfolioUrl);

  const meta = getFreelancerCustomMeta(freelancer);
  const displayTags = (
    meta.coreSkills.length > 0 ? meta.coreSkills : freelancer?.skills || []
  ).slice(0, 3);

  const portraitInner = (
    <>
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

      {/* Top Scrim for Transparent Rank Pill */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/55 via-slate-950/20 to-transparent" />

      {/* Bottom Scrim for Name, Role, College & Rating */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent ${
          variant === 'extended' ? 'h-[62%]' : 'h-[50%]'
        }`}
      />

      {/* Hairline Inner Frame */}
      <div
        className={`pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 ${
          variant === 'extended' ? '' : 'rounded-2xl'
        }`}
      />

      {/* Top-Left Transparent Rank Pill */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-center justify-between">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-black/20 backdrop-blur-md border border-white/40 text-white text-[11px] font-bold tracking-wide tabular-nums">
          #{rank}/{totalFreelancers}
        </span>
      </div>

      {/* Bottom Overlay: Name, Transparent Rating Pill, Role, College (and action buttons on Custom Service pages) */}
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

        {variant === 'extended' && (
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
        )}
      </div>
    </>
  );

  if (variant !== 'extended') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onDetails?.(freelancer)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onDetails?.(freelancer);
          }
        }}
        className={`group relative aspect-[5/6] w-full overflow-hidden rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-slate-900 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.32)] hover:shadow-[0_22px_44px_-16px_rgba(47,117,114,0.4)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5cbdb9] ${className}`}
      >
        {portraitInner}
      </div>
    );
  }

  return (
    <div
      onClick={() => onDetails?.(freelancer)}
      className={`group w-full rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-white overflow-hidden shadow-[0_12px_30px_-18px_rgba(15,23,42,0.22)] hover:shadow-[0_22px_44px_-16px_rgba(47,117,114,0.34)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col sm:flex-row cursor-pointer ${className}`}
    >
      {/* Left Section: Portrait Image Card Preserved As It Is */}
      <div className="relative aspect-[5/6] w-full sm:w-[225px] md:w-[240px] shrink-0 overflow-hidden bg-slate-900 select-none">
        {portraitInner}
      </div>

      {/* Right Attached Horizontal Section */}
      <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3.5 bg-gradient-to-br from-white via-[#fafdfd] to-[#f2faf9] border-t sm:border-t-0 sm:border-l border-[#e3efed]">
        <div className="space-y-3">
          {/* Status & Reply Pill Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#dceae8] text-[11px] font-semibold text-[#2f7572]">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  freelancer.status === 'On Campus'
                    ? 'bg-emerald-500'
                    : freelancer.status === 'In Class'
                      ? 'bg-amber-500'
                      : 'bg-[#5cbdb9]'
                }`}
              />
              <span>{freelancer.status || 'On Campus'}</span>
            </span>
            {parsedHostel.responseTime ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#cfe2df] shadow-[0_1px_2px_rgba(47,117,114,0.08)] text-[11px] font-semibold text-[#2f7572] tabular-nums shrink-0">
                <Clock className="w-3 h-3 text-[#2f7572] shrink-0" />
                <span>Replies {parsedHostel.responseTime}</span>
              </span>
            ) : null}
          </div>

          {/* Concise Bio Excerpt */}
          {freelancer.bio && (
            <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
              {freelancer.bio}
            </p>
          )}

          {/* Key Specialties Strip */}
          {displayTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {displayTags.map((tag) => {
                const isActive = highlightedSkills.includes(tag);
                return (
                  <span
                    key={tag}
                    className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                      isActive
                        ? 'border-[#5cbdb9] bg-[#ebf6f5] text-[#2f7572] font-semibold'
                        : 'border-[#e3efed] bg-white text-slate-700 font-medium'
                    }`}
                  >
                    {tag}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Anchored Starting Rate & Profile Link */}
        <div className="pt-3 border-t border-[#e7f1ef] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Starting From
            </span>
            <span className="text-base font-bold text-[#2f7572] tabular-nums">
              {lowestCostLabel}
            </span>
          </div>

          {portfolioUrl && (
            <a
              href={portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-white text-xs font-semibold text-[#2f7572] transition-colors shrink-0"
            >
              <span>My Profile</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

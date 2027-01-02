'use client';

import React, { memo, useEffect, useState } from 'react';
import { ChevronRight, Lock, Star } from 'lucide-react';
import VerifiedBadge, { getVerifiedBadgeVariant } from '@/components/common/VerifiedBadge';
import {
  DEFAULT_USER_ORGANIZATION,
  formatExperienceLabel,
  parseHostelInfo,
  resolveFreelancerPortrait,
  resolveFreelancerThumbnail,
} from '@/utils/freelancer';

function FreelancerCard({
  freelancer,
  isFreelancerAccount = false,
  variant = 'portrait',
  activeCategoryId = '',
  onMessage,
  onBlockedClick,
  onDetails,
  isPreview = false,
  className = '',
}) {
  const roleEntries = Array.isArray(freelancer?.roleEntries)
    ? freelancer.roleEntries
    : [];
  const matchedEntry =
    activeCategoryId && roleEntries.length > 0
      ? roleEntries.find((entry) => entry.categoryId === activeCategoryId)
      : null;

  const initialAvatarSrc = resolveFreelancerPortrait(freelancer);
  const initialThumbSrc = resolveFreelancerThumbnail({
    domain: matchedEntry?.domain || freelancer?.domain || '',
    thumbnail:
      matchedEntry?.thumbnailUrl ||
      freelancer?.thumbnailUrl ||
      freelancer?.thumbnail ||
      '',
  });
  const [avatarSrc, setAvatarSrc] = useState(initialAvatarSrc);
  const [thumbSrc, setThumbSrc] = useState(initialThumbSrc);

  useEffect(() => {
    setAvatarSrc(initialAvatarSrc);
  }, [initialAvatarSrc]);

  useEffect(() => {
    setThumbSrc(initialThumbSrc);
  }, [initialThumbSrc]);

  const displayAvatar = freelancer?.avatar || avatarSrc || initialAvatarSrc;
  const displayThumb =
    matchedEntry?.thumbnailUrl ||
    thumbSrc ||
    initialThumbSrc;

  const parsedHostel = parseHostelInfo(freelancer?.hostel);
  const isStudentCreator = freelancer?.isStudent !== false;
  const primarySubtitle = isStudentCreator
    ? freelancer?.college || parsedHostel.hall
    : freelancer?.organizationName || freelancer?.college || DEFAULT_USER_ORGANIZATION;
  const secondaryMeta = isStudentCreator
    ? freelancer?.branch || ''
    : freelancer?.experienceLabel || formatExperienceLabel(freelancer?.yearsOfExperience) || freelancer?.branch || 'Fresher';
  const statusLabel = isStudentCreator ? 'On Campus' : 'Available';
  const collegeName = primarySubtitle;
  const displayRole = matchedEntry?.role || freelancer?.role || 'Freelancer Role Title';
  const entryMinPrice =
    matchedEntry && Array.isArray(matchedEntry.services) && matchedEntry.services.length > 0
      ? Math.min(...matchedEntry.services.map((s) => Number(s.price) || 99))
      : matchedEntry?.startingPrice;
  const lowestCostDigits = String(
    entryMinPrice ?? freelancer?.lowestProjectCost ?? freelancer?.price ?? '99'
  ).replace(/\D/g, '');
  const lowestCostLabel = `₹${lowestCostDigits || '99'}`;
  const extraRolesCount = roleEntries.length > 1 ? roleEntries.length - 1 : 0;
  const specialistText =
    (matchedEntry && Array.isArray(matchedEntry.services) && matchedEntry.services.length > 0
      ? matchedEntry.services.map((s) => s.name).join(', ')
      : '') ||
    freelancer?.specialistIn ||
    (Array.isArray(freelancer?.customCoreSkills) && freelancer.customCoreSkills.length > 0
      ? freelancer.customCoreSkills.slice(0, 2).join(', ')
      : '') ||
    freelancer?.domain ||
    '';

  // HOMEPAGE CARD: Kept exactly as clean portrait card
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
        <img
          src={displayAvatar}
          alt={freelancer.name}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (displayAvatar !== '/images/freelancers/aarav-behera.jpg') {
              setAvatarSrc('/images/freelancers/aarav-behera.jpg');
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-slate-950/92 via-slate-950/48 to-transparent" />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />

        <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-3.5 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] sm:text-base font-bold text-white leading-tight truncate drop-shadow-sm flex items-center gap-1.5 min-w-0">
              <span className="truncate">{freelancer.name}</span>
              {(freelancer.isVerified || freelancer.verificationStatus === 'verified') && (
                <VerifiedBadge variant={getVerifiedBadgeVariant(freelancer)} />
              )}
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
          {!isStudentCreator && secondaryMeta && (
            <p className="text-[10px] font-medium text-white/75 truncate leading-snug">
              {secondaryMeta}
            </p>
          )}
        </div>
      </div>
    );
  }

  // CUSTOM SERVICES PAGE CARD: Classic marketplace gig card (16:10 Thumbnail + Circular Avatar + Role + Specialist + College + Starting From + Req for Project & Details)
  return (
    <article
      onClick={() => {
        if (!isPreview) onDetails?.(freelancer);
      }}
      className={`group w-full rounded-xl border border-[#dceae8] hover:border-[#8ec9c3] bg-white overflow-hidden shadow-[0_6px_20px_-14px_rgba(15,23,42,0.18)] hover:shadow-[0_14px_30px_-14px_rgba(47,117,114,0.28)] transition-all duration-300 flex flex-col ${
        isPreview ? '' : 'cursor-pointer'
      } ${className}`}
    >
      {/* Top: 16:10 Service Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ebf6f5] border-b border-[#edf4f3]">
        <img
          src={displayThumb}
          alt={`${freelancer.name} — ${freelancer.role}`}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (displayThumb !== '/images/categories/cat-custom-gd.jpg') {
              setThumbSrc('/images/categories/cat-custom-gd.jpg');
            }
          }}
          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      {/* Body */}
      <div className="flex-1 p-4 flex flex-col gap-3">
        {/* Identity Row: Circular Profile Avatar + Name + Rating */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-8 h-8 shrink-0">
              <img
                src={displayAvatar}
                alt={freelancer.name}
                loading="lazy"
                decoding="async"
                onError={() => {
                  if (displayAvatar !== '/images/freelancers/aarav-behera.jpg') {
                    setAvatarSrc('/images/freelancers/aarav-behera.jpg');
                  }
                }}
                className="w-8 h-8 rounded-full object-cover object-top border border-[#cfe2df]"
              />
              <span
                title={statusLabel}
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 leading-tight truncate flex items-center gap-1">
                <span className="truncate">{freelancer.name}</span>
                {(freelancer.isVerified || freelancer.verificationStatus === 'verified') && (
                  <VerifiedBadge variant={getVerifiedBadgeVariant(freelancer)} />
                )}
              </h3>
              <p className="text-[11px] font-medium text-[#2f7572] truncate">
                {collegeName}
                {!isStudentCreator && secondaryMeta ? ` · ${secondaryMeta}` : ''}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 tabular-nums shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#2f7572] text-[#2f7572]" />
            <span>{Number(freelancer.rating || 5).toFixed(1)}</span>
          </span>
        </div>

        {/* Role & Specialist */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-1 group-hover:text-[#2f7572] transition-colors">
              {displayRole}
            </p>
            {extraRolesCount > 0 && (
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#ebf6f5] border border-[#d4e7e4] text-[10px] font-semibold text-[#2f7572]">
                +{extraRolesCount} more
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 min-h-[2.5em]">
            {specialistText || 'Your selected specialties appear here'}
          </p>
        </div>

        {/* Bottom: Starting From + Actions */}
        <div className="mt-auto pt-3 border-t border-[#edf3f2] space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              Starting from {lowestCostLabel}
            </span>
            <span className="text-[11px] font-medium text-emerald-700">
              {statusLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 pt-0.5">
            {isFreelancerAccount ? (
              <button
                type="button"
                aria-disabled="true"
                title="Blocked for Freelancer accounts"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isPreview) onBlockedClick?.(freelancer);
                }}
                className="flex-[1.25] h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 text-[12px] font-medium tracking-[0.02em] inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
              >
                <Lock className="w-3 h-3 shrink-0" />
                <span>Blocked</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isPreview) onMessage?.(freelancer);
                }}
                className="flex-[1.3] h-9 px-3.5 rounded-lg bg-[#245e5b] hover:bg-[#1c4b49] active:scale-[0.99] border border-[#1e524f] text-white text-[12px] font-medium tracking-[0.02em] shadow-[0_1px_2px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.14)] inline-flex items-center justify-center transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Req for Project</span>
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!isPreview) onDetails?.(freelancer);
              }}
              className="group/btn flex-1 h-9 px-3 rounded-lg border border-[#c7dbd8] hover:border-[#245e5b] bg-[#fcfefe] hover:bg-[#f2f9f8] active:scale-[0.99] text-slate-800 hover:text-[#245e5b] text-[12px] font-medium tracking-[0.02em] shadow-[0_1px_2px_rgba(15,23,42,0.04)] inline-flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Details</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover/btn:text-[#245e5b] group-hover/btn:translate-x-0.5 transition-all" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default memo(FreelancerCard);

'use client';

import React from 'react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import SectionHeading from '@/components/common/SectionHeading';
import { parseHostelInfo } from '@/utils/freelancer';

export default function FreelancersSection({
  freelancers,
  freelancerRanks,
  isPaused,
  onSelectDetails,
}) {
  const renderCard = (f, keyPrefix) => {
    const rank = freelancerRanks[f.id] || freelancers.length;
    const collegeName = f.college || parseHostelInfo(f.hostel).hall;
    const domainLabel = f.domain || f.role;
    const initial = (f.name?.trim()?.[0] || 'F').toUpperCase();

    return (
      <div
        key={`${keyPrefix}-${f.id}`}
        className="relative w-[250px] sm:w-[270px] shrink-0 bg-white border border-[#e5eeee] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#5cbdb9] transition-colors"
      >
        <span className="absolute top-3.5 right-4 text-[11px] font-semibold text-[#2f7572] tabular-nums">
          #{rank}/{freelancers.length}
        </span>
        <div className="flex items-center gap-3.5 pr-9">
          {f.avatar ? (
            <img
              src={f.avatar}
              alt={f.name}
              className="w-12 h-12 rounded-full object-cover border border-[#e5eeee] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-sm flex items-center justify-center shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {f.name}
            </h3>
            <p className="text-xs font-medium text-[#2f7572] truncate mt-0.5">
              {f.role}
            </p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {f.branch}
            </p>
            <p className="text-[11px] font-medium text-slate-600 truncate mt-0.5">
              {collegeName}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span
            title={domainLabel}
            className="flex-1 min-w-0 py-2 px-3 rounded-full border border-[#dceae8] bg-[#f8fbfb] text-[#2f7572] text-[11px] sm:text-xs font-semibold text-center truncate"
          >
            {domainLabel}
          </span>
          <button
            type="button"
            onClick={() => onSelectDetails(f)}
            className="shrink-0 py-2 px-4 sm:px-5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-xs font-semibold transition-colors cursor-pointer"
          >
            Details
          </button>
        </div>
      </div>
    );
  };

  return (
    <section
      id="freelancers-section"
      className="scroll-mt-20 bg-white py-6 sm:py-8"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-5">
          <SectionHeading>Know Our Freelancers</SectionHeading>
        </div>

        {freelancers.length === 0 ? (
          <EmptyPageNotice
            image="/images/banners/why-fyvora-banner.jpg"
            imageAlt="Fyvora Campus Freelancers"
            text="Student freelancers joining soon."
            compact
          />
        ) : freelancers.length === 1 ? (
          <div className="flex pb-2">{renderCard(freelancers[0], 'single')}</div>
        ) : (
          <div className="fyvora-marquee-viewport no-scrollbar pb-2">
            <div
              className="animate-fyvora-marquee"
              style={isPaused ? { animationPlayState: 'paused' } : undefined}
            >
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex gap-5 pr-5 shrink-0">
                  {freelancers.map((f) => renderCard(f, dupIdx))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

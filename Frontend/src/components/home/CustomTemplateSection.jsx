'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import ProtectedImage from '@/components/common/ProtectedImage';
import SectionHeading from '@/components/common/SectionHeading';
import { CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';

export default function CustomTemplateSection({
  customCategoryCounts,
  onSelectCustomCategory,
}) {
  return (
    <section
      id="custom-template-section"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6 sm:pt-2 sm:pb-8"
    >
      <div className="mb-4 sm:mb-5">
        <SectionHeading>Get Your Custom Projects</SectionHeading>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {CUSTOM_TEMPLATE_CATEGORIES.map((cat, idx) => {
          const count = customCategoryCounts[cat.id] || 0;
          const freelancerCountLabel =
            count > 0
              ? `${count} ${count === 1 ? 'Freelancer' : 'Freelancers'}`
              : 'Available shortly';
          const kbClass = `fyvora-kenburns-${((idx + 2) % 4) + 1}`;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCustomCategory(cat.id)}
              onContextMenu={(e) => e.preventDefault()}
              style={{ '--sheen-delay': `${idx * 1.4 + 0.7}s` }}
              className="group fyvora-card-sheen relative aspect-[6/5] sm:aspect-[5/4] w-full text-left rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-slate-900 overflow-hidden shadow-[0_10px_26px_-16px_rgba(15,23,42,0.28)] hover:shadow-[0_18px_36px_-14px_rgba(47,117,114,0.38)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none protected-media"
            >
              {/* Single full-bleed protected service image with smooth hero-style Ken Burns motion */}
              <div
                className={`absolute inset-0 w-full h-full ${kbClass}`}
                style={{ animationDelay: `${idx * 0.6}s` }}
              >
                <ProtectedImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Classic bottom gradient scrim so overlaid title and freelancer count remain sharp */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[64%] bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />

              {/* Hairline inner frame */}
              <div className="pointer-events-none absolute inset-0 z-[6] rounded-2xl ring-1 ring-inset ring-white/15" />

              {/* Overlaid title & freelancer count */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-[15px] font-bold text-white leading-snug tracking-tight drop-shadow-sm group-hover:text-[#9ee0dc] transition-colors break-words">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs font-medium text-white/85 mt-0.5 tabular-nums">
                    {freelancerCountLabel}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/15 group-hover:bg-[#5cbdb9] border border-white/35 group-hover:border-[#5cbdb9] text-white flex items-center justify-center shrink-0 backdrop-blur-sm transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

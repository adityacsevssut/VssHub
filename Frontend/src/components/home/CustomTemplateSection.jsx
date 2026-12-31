'use client';

import React, { memo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import ProtectedImage from '@/components/common/ProtectedImage';
import SectionHeading from '@/components/common/SectionHeading';
import { CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';

const MOBILE_ASPECT_CLASSES = {
  0: 'aspect-[4/5]', // Left top: tall (1.25)
  1: 'aspect-[4/3]', // Right top: shorter (0.75)
  2: 'aspect-[6/5]', // Left bottom: balanced landscape (0.83) -> col total 2.08
  3: 'aspect-[4/5]', // Right bottom: tall (1.25) -> col total 2.00
};

function CustomProjectMasonryCard({
  cat,
  idx,
  count,
  aspectClass,
  onSelectCustomCategory,
}) {
  const freelancerCountLabel =
    count > 0
      ? `${count} ${count === 1 ? 'Freelancer' : 'Freelancers'}`
      : 'Available shortly';
  const kbClass = `fyvora-kenburns-${((idx + 2) % 4) + 1}`;

  return (
    <button
      type="button"
      onClick={() => onSelectCustomCategory(cat.id)}
      onContextMenu={(e) => e.preventDefault()}
      style={{ '--sheen-delay': `${idx * 1.4 + 0.7}s` }}
      className={`group fyvora-card-sheen relative w-full ${aspectClass} text-left rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-slate-900 overflow-hidden shadow-[0_10px_26px_-16px_rgba(15,23,42,0.28)] hover:shadow-[0_18px_36px_-14px_rgba(47,117,114,0.38)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none protected-media focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5cbdb9]`}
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
}

function CustomTemplateSection({
  customCategoryCounts,
  onSelectCustomCategory,
}) {
  const leftColumn = [
    { cat: CUSTOM_TEMPLATE_CATEGORIES[0], idx: 0 },
    { cat: CUSTOM_TEMPLATE_CATEGORIES[2], idx: 2 },
  ].filter((item) => item.cat);
  const rightColumn = [
    { cat: CUSTOM_TEMPLATE_CATEGORIES[1], idx: 1 },
    { cat: CUSTOM_TEMPLATE_CATEGORIES[3], idx: 3 },
  ].filter((item) => item.cat);

  const extraItems = CUSTOM_TEMPLATE_CATEGORIES.slice(4).map((cat, i) => ({
    cat,
    idx: i + 4,
  }));

  return (
    <section
      id="custom-template-section"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6 sm:pt-2 sm:pb-8"
    >
      <div className="mb-4 sm:mb-5">
        <SectionHeading>Get Your Custom Projects</SectionHeading>
      </div>

      {/* Mobile: staggered 2-column masonry + full-width banner for 5th category */}
      <div className="space-y-3.5 md:hidden">
        <div className="grid grid-cols-2 gap-3.5 items-start">
          <div className="space-y-3.5 min-w-0">
            {leftColumn.map(({ cat, idx }) => (
              <CustomProjectMasonryCard
                key={cat.id}
                cat={cat}
                idx={idx}
                count={customCategoryCounts[cat.id] || 0}
                aspectClass={MOBILE_ASPECT_CLASSES[idx] || 'aspect-[4/5]'}
                onSelectCustomCategory={onSelectCustomCategory}
              />
            ))}
          </div>

          <div className="space-y-3.5 min-w-0">
            {rightColumn.map(({ cat, idx }) => (
              <CustomProjectMasonryCard
                key={cat.id}
                cat={cat}
                idx={idx}
                count={customCategoryCounts[cat.id] || 0}
                aspectClass={MOBILE_ASPECT_CLASSES[idx] || 'aspect-[4/3]'}
                onSelectCustomCategory={onSelectCustomCategory}
              />
            ))}
          </div>
        </div>

        {extraItems.map(({ cat, idx }) => (
          <CustomProjectMasonryCard
            key={cat.id}
            cat={cat}
            idx={idx}
            count={customCategoryCounts[cat.id] || 0}
            aspectClass="aspect-[16/9]"
            onSelectCustomCategory={onSelectCustomCategory}
          />
        ))}
      </div>

      {/* Desktop (md+): balanced 3-col tablet / 5-col desktop row */}
      <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-5 items-start">
        {CUSTOM_TEMPLATE_CATEGORIES.map((cat, idx) => (
          <CustomProjectMasonryCard
            key={cat.id}
            cat={cat}
            idx={idx}
            count={customCategoryCounts[cat.id] || 0}
            aspectClass="aspect-[5/4]"
            onSelectCustomCategory={onSelectCustomCategory}
          />
        ))}
      </div>
    </section>
  );
}

export default memo(CustomTemplateSection);

'use client';

import React, { memo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionHeading from '@/components/common/SectionHeading';
import { CATEGORIES } from '@/data/categories';

const MOBILE_ASPECT_CLASSES = {
  0: 'aspect-[4/5]', // Left top: tall (1.25)
  1: 'aspect-[4/3]', // Right top: shorter (0.75)
  2: 'aspect-[6/5]', // Left bottom: balanced landscape (0.83) -> col total 2.08
  3: 'aspect-[4/5]', // Right bottom: tall (1.25) -> col total 2.00
};

function CategoryMasonryCard({
  cat,
  idx,
  count,
  aspectClass,
  onSelectCategory,
}) {
  const templateCountLabel =
    count > 0
      ? `${count} ${count === 1 ? 'Template' : 'Templates'}`
      : 'Adding soon';
  const kbClass = `fyvora-kenburns-${(idx % 4) + 1}`;

  return (
    <button
      type="button"
      onClick={() => onSelectCategory(cat.id)}
      style={{ '--sheen-delay': `${idx * 1.4}s` }}
      className={`group fyvora-card-sheen relative w-full ${aspectClass} text-left rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] bg-slate-900 overflow-hidden shadow-[0_10px_26px_-16px_rgba(15,23,42,0.28)] hover:shadow-[0_18px_36px_-14px_rgba(47,117,114,0.38)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5cbdb9]`}
    >
      {/* Original category image + Ken Burns motion */}
        <img
          src={cat.image}
          alt={cat.name}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover object-center ${kbClass}`}
        />

      {/* Classic bottom gradient scrim so overlaid title and count remain sharp */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />

      {/* Hairline inner frame */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/15" />

      {/* Overlaid title & template count */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-[15px] font-bold text-white leading-snug tracking-tight drop-shadow-sm group-hover:text-[#9ee0dc] transition-colors break-words">
            {cat.name}
          </h3>
          <p className="text-[11px] sm:text-xs font-medium text-white/85 mt-0.5 tabular-nums">
            {templateCountLabel}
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

function CategorySection({ categoryCounts, onSelectCategory }) {
  const leftColumn = [
    { cat: CATEGORIES[0], idx: 0 },
    { cat: CATEGORIES[2], idx: 2 },
  ].filter((item) => item.cat);
  const rightColumn = [
    { cat: CATEGORIES[1], idx: 1 },
    { cat: CATEGORIES[3], idx: 3 },
  ].filter((item) => item.cat);

  return (
    <section
      id="services-section"
      className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 sm:pt-10 sm:pb-8"
    >
      <div className="mb-4 sm:mb-5">
        <SectionHeading>Get Pre-Customised Template</SectionHeading>
      </div>

      {/* Mobile: staggered 2-column editorial masonry matching reference layout */}
      <div className="grid grid-cols-2 gap-3.5 items-start md:hidden">
        <div className="space-y-3.5 min-w-0">
          {leftColumn.map(({ cat, idx }) => (
            <CategoryMasonryCard
              key={cat.id}
              cat={cat}
              idx={idx}
              count={categoryCounts[cat.id] || 0}
              aspectClass={MOBILE_ASPECT_CLASSES[idx] || 'aspect-[4/5]'}
              onSelectCategory={onSelectCategory}
            />
          ))}
        </div>

        <div className="space-y-3.5 min-w-0">
          {rightColumn.map(({ cat, idx }) => (
            <CategoryMasonryCard
              key={cat.id}
              cat={cat}
              idx={idx}
              count={categoryCounts[cat.id] || 0}
              aspectClass={MOBILE_ASPECT_CLASSES[idx] || 'aspect-[4/3]'}
              onSelectCategory={onSelectCategory}
            />
          ))}
        </div>
      </div>

      {/* Desktop (md+): clean 4-column editorial row with caption below each image */}
      <div className="hidden md:grid md:grid-cols-4 gap-4 lg:gap-5 items-start">
        {CATEGORIES.map((cat, idx) => (
          <CategoryMasonryCard
            key={cat.id}
            cat={cat}
            idx={idx}
            count={categoryCounts[cat.id] || 0}
            aspectClass="aspect-[5/4]"
            onSelectCategory={onSelectCategory}
          />
        ))}
      </div>
    </section>
  );
}

export default memo(CategorySection);

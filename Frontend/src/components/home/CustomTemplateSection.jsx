'use client';

import React from 'react';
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
        <SectionHeading>Get Custom Template</SectionHeading>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {CUSTOM_TEMPLATE_CATEGORIES.map((cat) => {
          const count = customCategoryCounts[cat.id] || 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCustomCategory(cat.id)}
              onContextMenu={(e) => e.preventDefault()}
              className="group text-left rounded-xl border border-[#e5eeee] bg-white hover:border-[#5cbdb9] hover:bg-[#ebf6f5]/45 transition-all duration-200 flex flex-col overflow-hidden protected-media"
            >
              <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#f4f8f7] border-b border-[#edf4f3]">
                <ProtectedImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-end min-w-0">
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug group-hover:text-[#2f7572] transition-colors break-words">
                  {cat.name}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
                  {count > 0
                    ? `${count} ${count === 1 ? 'freelancer' : 'freelancers'}`
                    : 'Onboarding soon'}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

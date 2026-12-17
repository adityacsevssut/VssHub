import React from 'react';
import SectionHeading from '@/components/common/SectionHeading';
import { WHY_CHOOSE_FYVORA } from '@/data/features';

export default function WhyFyvoraSection() {
  return (
    <section
      id="about-fyvora-section"
      className="scroll-mt-20 bg-white py-8 sm:py-10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-5 sm:mb-6">
          <SectionHeading>Why to Choose Fyvora</SectionHeading>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {WHY_CHOOSE_FYVORA.map((item) => (
            <div
              key={item.step}
              className="group relative bg-white rounded-2xl border border-[#dceae8] hover:border-[#5cbdb9] p-5 sm:p-6 shadow-[0_8px_24px_-20px_rgba(47,117,114,0.25)] hover:shadow-[0_14px_30px_-18px_rgba(47,117,114,0.28)] flex flex-col justify-between transition-all duration-200"
            >
              <div>
                <div className="pb-3.5 border-b border-[#edf4f3] flex items-center justify-between">
                  <span className="inline-flex items-center justify-center min-w-[38px] h-8 px-2.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-sm font-bold text-[#2f7572] tabular-nums group-hover:bg-[#2f7572] group-hover:text-white group-hover:border-[#2f7572] transition-colors">
                    {item.step}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-[#2f7572] transition-colors mt-4 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 sm:mt-6 rounded-2xl overflow-hidden border border-[#e5eeee] bg-[#ebf6f5]">
          <img
            src="/images/banners/why-fyvora-banner.jpg"
            alt="University students collaborating across campuses"
            className="w-full aspect-[16/9] sm:aspect-auto sm:h-80 lg:h-[420px] object-cover object-[50%_55%] block"
          />
        </div>
      </div>
    </section>
  );
}

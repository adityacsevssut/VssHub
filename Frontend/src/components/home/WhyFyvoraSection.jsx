import React from 'react';
import SectionHeading from '@/components/common/SectionHeading';
import { WHY_CHOOSE_FYVORA } from '@/data/features';

export default function WhyFyvoraSection() {
  return (
    <section
      id="about-fyvora-section"
      className="scroll-mt-20 bg-white py-10 sm:py-14"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10">
          <SectionHeading>Why to Choose Fyvora</SectionHeading>
        </div>

        <div className="space-y-10 sm:space-y-14">
          {WHY_CHOOSE_FYVORA.map((item, idx) => {
            const imageOnLeft = idx % 2 === 1;
            return (
              <div
                key={item.step}
                className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center"
              >
                {/* Text Column (Left for 01 & 03, Right for 02 & 04 on desktop) */}
                <div
                  className={`md:col-span-6 space-y-3 ${
                    imageOnLeft ? 'md:order-2 md:pl-4 lg:pl-8' : 'md:order-1 md:pr-4 lg:pr-8'
                  } order-2`}
                >
                  <div className="inline-flex items-center gap-2.5">
                    <span
                      className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                      {item.eyebrow}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight">
                    {item.title}
                  </h3>

                  <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed max-w-lg">
                    {item.description}
                  </p>
                </div>

                {/* Transparent Cutout Illustration Column (Right for 01 & 03, Left for 02 & 04 on desktop) */}
                <div
                  className={`md:col-span-6 flex items-center justify-center ${
                    imageOnLeft ? 'md:order-1' : 'md:order-2'
                  } order-1`}
                >
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    loading="lazy"
                    className="w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px] h-auto object-contain select-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

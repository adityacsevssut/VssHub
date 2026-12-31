import React from 'react';
import { ArrowRight } from 'lucide-react';
import InViewStage from '@/components/common/InViewStage';
import SectionHeading from '@/components/common/SectionHeading';
import WhyFyvoraIllustration from '@/components/home/WhyFyvoraIllustration';
import { WHY_CHOOSE_FYVORA } from '@/data/features';

export default function WhyFyvoraSection() {
  return (
    <section
      id="about-fyvora-section"
      className="scroll-mt-20 bg-white py-10 sm:py-14 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10">
          <SectionHeading>Why to Choose Fyvora</SectionHeading>
        </div>

        <div className="space-y-10 sm:space-y-14">
          {WHY_CHOOSE_FYVORA.map((item, idx) => {
            const imageOnLeft = idx % 2 === 1;
            return (
              <InViewStage
                key={item.step}
                className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center"
              >
                {/* Classic Editorial Card Column (Left for 01 & 03, Right for 02 & 04 on desktop) */}
                <div
                  className={`md:col-span-6 ${
                    imageOnLeft ? 'md:order-2' : 'md:order-1'
                  } order-2`}
                >
                  <div
                    className="fyvora-orbit-card"
                    style={{ '--orbit-delay': `${idx * -1.1}s` }}
                  >
                    <div className="fyvora-orbit-card-inner px-6 py-6 sm:px-8 sm:py-7 text-left">
                      <div className="inline-flex items-center gap-2.5">
                        <span
                          className="w-6 h-[2px] rounded-full bg-[#2f7572] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2f7572]">
                          {item.eyebrow}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-xl font-bold text-slate-900 leading-snug tracking-tight mt-2.5 text-left">
                        {item.title}
                      </h3>

                      <p className="text-[13px] sm:text-sm text-slate-600 leading-[1.6] mt-2 text-justify [hyphens:auto]">
                        {item.description}
                      </p>

                      {item.points?.length > 0 && (
                        <ul className="mt-4 pt-4 border-t border-[#edf4f3] space-y-2.5">
                          {item.points.map((pt) => (
                            <li
                              key={pt.label}
                              className="group/pt grid grid-cols-[16px_minmax(0,1fr)] items-start gap-2.5 text-[13px] text-slate-600 leading-[1.55] text-left"
                            >
                              <span
                                className="mt-[2px] inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#ebf6f5] border border-[#cfe5e2] text-[#2f7572] shrink-0 transition-transform duration-200 group-hover/pt:translate-x-0.5"
                                aria-hidden="true"
                              >
                                <ArrowRight className="w-2.5 h-2.5 stroke-[2.5]" />
                              </span>
                              <span className="min-w-0 text-justify [hyphens:auto]">
                                <strong className="font-semibold text-slate-800">
                                  {pt.label}:
                                </strong>{' '}
                                {pt.text}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                {/* Transparent Cutout Illustration Column (Right for 01 & 03, Left for 02 & 04 on desktop) */}
                <div
                  className={`md:col-span-6 flex items-center justify-center min-w-0 overflow-x-clip ${
                    imageOnLeft ? 'md:order-1' : 'md:order-2'
                  } order-1`}
                >
                  <WhyFyvoraIllustration step={item.step} alt={item.imageAlt} />
                </div>
              </InViewStage>
            );
          })}
        </div>
      </div>
    </section>
  );
}

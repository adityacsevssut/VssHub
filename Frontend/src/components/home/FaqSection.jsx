'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { HOME_FAQS } from '@/data/faqs';

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq-section"
      className="scroll-mt-20 bg-white py-10 sm:py-14 border-t border-[#e5eeee]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-start">
          <div className="md:col-span-4 lg:col-span-4">
            <h2 className="text-3xl sm:text-[34px] font-normal text-slate-900 tracking-tight leading-tight">
              FAQs
            </h2>
          </div>

          <div className="md:col-span-8 lg:col-span-8 border-t border-[#e5eeee] md:border-t-0">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.id} className="border-b border-[#e5eeee]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left group focus:outline-none"
                  >
                    <span className="text-[15px] sm:text-base font-semibold text-slate-900 group-hover:text-[#2f7572] transition-colors">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isOpen
                          ? 'rotate-180 text-[#2f7572]'
                          : 'text-slate-500 group-hover:text-[#2f7572]'
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="pb-5 pr-6 text-sm text-slate-600 leading-relaxed text-justify [hyphens:auto]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

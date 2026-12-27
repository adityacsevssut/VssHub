'use client';

import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import InteractiveMarquee from '@/components/common/InteractiveMarquee';
import SectionHeading from '@/components/common/SectionHeading';
import { STUDENT_REVIEWS } from '@/data/reviews';

export default function ReviewsSection({ reviews = STUDENT_REVIEWS }) {
  const marqueeControllerRef = useRef(null);
  const [canSlide, setCanSlide] = useState(false);

  return (
    <section className="bg-[#ebf6f5] py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-5">
          <SectionHeading>Verified Student Feedback</SectionHeading>
          {reviews.length > 1 && canSlide && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => marqueeControllerRef.current?.scrollBy(-340)}
                className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors cursor-pointer"
                aria-label="Scroll reviews left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => marqueeControllerRef.current?.scrollBy(340)}
                className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors cursor-pointer"
                aria-label="Scroll reviews right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <EmptyPageNotice
            image="/images/banners/hero-mobile.jpg"
            imageAlt="Fyvora Student Reviews"
            text="Student reviews arriving soon."
            compact
          />
        ) : (
          <InteractiveMarquee
            controllerRef={marqueeControllerRef}
            speedPxPerSec={28}
            onOverflowChange={setCanSlide}
          >
            {(dupIdx) =>
              reviews.map((rev) => (
                <div
                  key={`${dupIdx}-${rev.id}`}
                  className="w-[300px] sm:w-[340px] shrink-0 bg-white border border-[#dceae8] rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-4">
                      {[...Array(5)].map((_, s) => {
                        const score = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5)));
                        const filled = s < score;
                        return (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              filled
                                ? 'fill-[#5cbdb9] text-[#5cbdb9]'
                                : 'text-slate-200'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed font-normal">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#eef5f4] flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="w-10 h-10 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-sm flex items-center justify-center shrink-0"
                    >
                      {(rev.name?.trim()?.[0] || 'S').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {rev.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{rev.meta}</p>
                    </div>
                  </div>
                </div>
              ))
            }
          </InteractiveMarquee>
        )}
      </div>
    </section>
  );
}

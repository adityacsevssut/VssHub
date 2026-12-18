'use client';

import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import SectionHeading from '@/components/common/SectionHeading';
import { STUDENT_REVIEWS } from '@/data/reviews';

export default function ReviewsSection({ reviews = STUDENT_REVIEWS }) {
  const reviewTrackRef = useRef(null);
  const reviewTweenRef = useRef(null);

  useEffect(() => {
    return () => {
      if (reviewTweenRef.current) cancelAnimationFrame(reviewTweenRef.current);
    };
  }, []);

  const nudgeReviewsMarquee = (deltaMs) => {
    const anim = reviewTrackRef.current?.getAnimations?.()[0];
    if (!anim) return;
    if (reviewTweenRef.current) cancelAnimationFrame(reviewTweenRef.current);

    const duration = 36000;
    const startTime = Number(anim.currentTime) || 0;
    const startPerf = performance.now();
    const tweenMs = 260;

    const tick = (now) => {
      const p = Math.min((now - startPerf) / tweenMs, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = startTime + deltaMs * eased;
      anim.currentTime = ((next % duration) + duration) % duration;
      if (p < 1) {
        reviewTweenRef.current = requestAnimationFrame(tick);
      } else {
        reviewTweenRef.current = null;
      }
    };
    reviewTweenRef.current = requestAnimationFrame(tick);
  };

  return (
    <section className="bg-[#ebf6f5] py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-5">
          <SectionHeading>Verified Student Feedback</SectionHeading>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => nudgeReviewsMarquee(-6000)}
                className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors"
                aria-label="Scroll reviews left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => nudgeReviewsMarquee(6000)}
                className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors"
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
          <div className="fyvora-marquee-viewport no-scrollbar pb-2">
            <div
              ref={reviewTrackRef}
              className="animate-fyvora-marquee animate-fyvora-marquee-slow"
            >
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex gap-5 pr-5 shrink-0">
                  {reviews.map((rev) => (
                  <div
                    key={`${dupIdx}-${rev.id}`}
                    className="w-[300px] sm:w-[340px] shrink-0 bg-white border border-[#dceae8] rounded-xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-1 mb-4">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className="w-4 h-4 fill-[#5cbdb9] text-[#5cbdb9]"
                          />
                        ))}
                      </div>
                      <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed font-normal">
                        &ldquo;{rev.quote}&rdquo;
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-[#eef5f4] flex items-center gap-3">
                      {rev.avatar ? (
                        <img
                          src={rev.avatar}
                          alt={rev.name}
                          className="w-10 h-10 rounded-full object-cover border border-[#e5eeee] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#ebf6f5] border border-[#dceae8] text-[#2f7572] font-bold text-xs flex items-center justify-center shrink-0">
                          {(rev.name?.trim()?.[0] || 'S').toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {rev.name}
                        </p>
                        <p className="text-xs text-slate-500">{rev.meta}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}

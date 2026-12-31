'use client';

import React, { memo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import FreelancerCard from '@/components/common/FreelancerCard';
import InteractiveMarquee from '@/components/common/InteractiveMarquee';
import SectionHeading from '@/components/common/SectionHeading';
import { FreelancerPortraitSkeleton } from '@/components/common/SkeletonCards';

function FreelancersSection({
  freelancers,
  loading = false,
  loadingMore = false,
  hasMore = false,
  totalCount = 0,
  onLoadMore,
  isPaused,
  isFreelancerAccount = false,
  freelancerChatBlockedMsg = "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.",
  showToast,
  onSelectMessage,
  onSelectDetails,
}) {
  const marqueeControllerRef = useRef(null);
  const [canSlide, setCanSlide] = useState(false);

  const handleBlockedClick = () => {
    showToast?.(freelancerChatBlockedMsg);
  };

  if (loading && (!Array.isArray(freelancers) || freelancers.length === 0)) {
    return (
      <section
        id="freelancers-section"
        className="scroll-mt-20 bg-white py-6 sm:py-8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-4 sm:mb-5">
            <SectionHeading>Know Our Freelancers</SectionHeading>
          </div>
          <div className="flex gap-4 overflow-hidden">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="w-[225px] sm:w-[240px] shrink-0">
                <FreelancerPortraitSkeleton />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!Array.isArray(freelancers) || freelancers.length === 0) {
    return null;
  }

  const remainingCount = Math.max(0, totalCount - freelancers.length);

  const renderCard = (f, keyPrefix) => {
    return (
      <div key={`${keyPrefix}-${f.id}`} className="w-[225px] sm:w-[240px] shrink-0">
        <FreelancerCard
          freelancer={f}
          isFreelancerAccount={isFreelancerAccount}
          onMessage={onSelectMessage}
          onBlockedClick={handleBlockedClick}
          onDetails={onSelectDetails}
        />
      </div>
    );
  };

  return (
    <section
      id="freelancers-section"
      className="scroll-mt-20 bg-white py-6 sm:py-8"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5">
          <SectionHeading>Know Our Freelancers</SectionHeading>
          <div className="flex flex-wrap items-center gap-2">
            {hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => onLoadMore?.()}
                className="h-9 px-3.5 rounded-full border border-[#2f7572] bg-white hover:bg-[#ebf6f5] text-[#2f7572] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {loadingMore
                    ? 'Loading...'
                    : `Load Next ${Math.min(10, remainingCount || 10)}`}
                </span>
              </button>
            )}
            {freelancers.length > 1 && canSlide && (
              <>
                <button
                  type="button"
                  onClick={() => marqueeControllerRef.current?.scrollBy(-260)}
                  className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors cursor-pointer"
                  aria-label="Scroll freelancers left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => marqueeControllerRef.current?.scrollBy(260)}
                  className="w-9 h-9 rounded-full border border-[#cde4e1] hover:border-[#5cbdb9] flex items-center justify-center text-[#2f7572] bg-white transition-colors cursor-pointer"
                  aria-label="Scroll freelancers right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {freelancers.length === 1 && !loadingMore ? (
          <div className="flex pb-2">{renderCard(freelancers[0], 'single')}</div>
        ) : (
          <InteractiveMarquee
            controllerRef={marqueeControllerRef}
            speedPxPerSec={36}
            isPaused={isPaused || loadingMore}
            onOverflowChange={setCanSlide}
          >
            {(dupKey) => (
              <>
                {freelancers.map((f) => renderCard(f, dupKey))}
                {loadingMore &&
                  [0, 1].map((n) => (
                    <div
                      key={`${dupKey}-skel-${n}`}
                      className="w-[225px] sm:w-[240px] shrink-0"
                    >
                      <FreelancerPortraitSkeleton />
                    </div>
                  ))}
              </>
            )}
          </InteractiveMarquee>
        )}
      </div>
    </section>
  );
}

export default memo(FreelancersSection);

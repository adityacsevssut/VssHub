'use client';

import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import FreelancerCard from '@/components/common/FreelancerCard';
import InteractiveMarquee from '@/components/common/InteractiveMarquee';
import SectionHeading from '@/components/common/SectionHeading';

export default function FreelancersSection({
  freelancers,
  freelancerRanks,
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

  const renderCard = (f, keyPrefix) => {
    const rank = freelancerRanks[f.id] || freelancers.length;

    return (
      <div key={`${keyPrefix}-${f.id}`} className="w-[225px] sm:w-[240px] shrink-0">
        <FreelancerCard
          freelancer={f}
          rank={rank}
          totalFreelancers={freelancers.length}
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
          {freelancers.length > 1 && canSlide && (
            <div className="flex items-center gap-2">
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
            </div>
          )}
        </div>

        {freelancers.length === 0 ? (
          <EmptyPageNotice
            image="/images/banners/why-fyvora-banner.jpg"
            imageAlt="Fyvora Campus Freelancers"
            text="Student freelancers joining soon."
            compact
          />
        ) : freelancers.length === 1 ? (
          <div className="flex pb-2">{renderCard(freelancers[0], 'single')}</div>
        ) : (
          <InteractiveMarquee
            controllerRef={marqueeControllerRef}
            speedPxPerSec={36}
            isPaused={isPaused}
            onOverflowChange={setCanSlide}
          >
            {(dupKey) => freelancers.map((f) => renderCard(f, dupKey))}
          </InteractiveMarquee>
        )}
      </div>
    </section>
  );
}

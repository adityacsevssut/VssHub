'use client';

import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import FreelancerCard from '@/components/common/FreelancerCard';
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
  const [blockedAlertOpen, setBlockedAlertOpen] = useState(false);

  const handleBlockedClick = () => {
    setBlockedAlertOpen(true);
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
        <div className="mb-4 sm:mb-5">
          <SectionHeading>Know Our Freelancers</SectionHeading>
        </div>

        {blockedAlertOpen && isFreelancerAccount && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50/85 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-rose-800"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{freelancerChatBlockedMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setBlockedAlertOpen(false)}
              aria-label="Dismiss notice"
              className="p-1 rounded-full hover:bg-rose-100 text-rose-600 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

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
          <div className="fyvora-marquee-viewport no-scrollbar pb-2">
            <div
              className="animate-fyvora-marquee"
              style={isPaused ? { animationPlayState: 'paused' } : undefined}
            >
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex gap-5 pr-5 shrink-0">
                  {freelancers.map((f) => renderCard(f, dupIdx))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

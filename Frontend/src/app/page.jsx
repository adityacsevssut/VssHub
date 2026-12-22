'use client';

import React, { useEffect } from 'react';
import CategorySection from '@/components/home/CategorySection';
import CustomTemplateSection from '@/components/home/CustomTemplateSection';
import FaqSection from '@/components/home/FaqSection';
import FreelancersSection from '@/components/home/FreelancersSection';
import HeroSection from '@/components/home/HeroSection';
import ReviewsSection from '@/components/home/ReviewsSection';
import WhyFyvoraSection from '@/components/home/WhyFyvoraSection';
import { useFyvora } from '@/context/FyvoraContext';

export default function HomePage() {
  const {
    categoryCounts,
    customCategoryCounts,
    freelancers,
    freelancerRanks,
    isFreelancerModalOpen,
    isFreelancerAccount,
    freelancerChatBlockedMsg,
    showToast,
    openCategoryPage,
    openCustomTemplatePage,
    setDetailFreelancer,
    setSelectedFreelancer,
    setHireMessage,
  } = useFyvora();

  // Support smooth scroll when navigating to /#section from inner routes
  useEffect(() => {
    const hash = window.location.hash?.replace(/^#/, '');
    if (!hash) return;
    const t = setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <main className="flex-1">
      <HeroSection />
      <CategorySection
        categoryCounts={categoryCounts}
        onSelectCategory={openCategoryPage}
      />
      <CustomTemplateSection
        customCategoryCounts={customCategoryCounts}
        onSelectCustomCategory={openCustomTemplatePage}
      />
      <FreelancersSection
        freelancers={freelancers}
        freelancerRanks={freelancerRanks}
        isPaused={isFreelancerModalOpen}
        isFreelancerAccount={isFreelancerAccount}
        freelancerChatBlockedMsg={freelancerChatBlockedMsg}
        showToast={showToast}
        onSelectMessage={(f) => {
          setHireMessage('');
          setSelectedFreelancer(f);
        }}
        onSelectDetails={setDetailFreelancer}
      />
      <ReviewsSection />
      <WhyFyvoraSection />
      <FaqSection />
    </main>
  );
}

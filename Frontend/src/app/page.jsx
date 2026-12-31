'use client';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import CategorySection from '@/components/home/CategorySection';
import CustomTemplateSection from '@/components/home/CustomTemplateSection';
import HeroSection from '@/components/home/HeroSection';
import { useFyvora } from '@/context/FyvoraContext';

// Code-split below-the-fold sections into separate JS chunks for faster initial page load
const FreelancersSection = dynamic(
  () => import('@/components/home/FreelancersSection')
);
const ReviewsSection = dynamic(
  () => import('@/components/home/ReviewsSection')
);
const WhyFyvoraSection = dynamic(
  () => import('@/components/home/WhyFyvoraSection')
);
const FaqSection = dynamic(() => import('@/components/home/FaqSection'));

export default function HomePage() {
  const {
    categoryCounts,
    customCategoryCounts,
    freelancers,
    freelancersLoading,
    freelancersLoadingMore,
    freelancersTotal,
    freelancersHasMore,
    loadMoreHomeFreelancers,
    reviews,
    isFreelancerModalOpen,
    isFreelancerAccount,
    freelancerChatBlockedMsg,
    showToast,
    openCategoryPage,
    openCustomTemplatePage,
    openFreelancerDetailsPage,
    openMessageFreelancer,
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
        loading={freelancersLoading}
        loadingMore={freelancersLoadingMore}
        hasMore={freelancersHasMore}
        totalCount={freelancersTotal}
        onLoadMore={loadMoreHomeFreelancers}
        isPaused={isFreelancerModalOpen}
        isFreelancerAccount={isFreelancerAccount}
        freelancerChatBlockedMsg={freelancerChatBlockedMsg}
        showToast={showToast}
        onSelectMessage={(f) => openMessageFreelancer(f)}
        onSelectDetails={openFreelancerDetailsPage}
      />
      <ReviewsSection reviews={reviews} />
      <WhyFyvoraSection />
      <FaqSection />
    </main>
  );
}

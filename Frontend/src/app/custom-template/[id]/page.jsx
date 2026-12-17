'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import CustomTemplatePageView from '@/components/store/CustomTemplatePageView';
import { useFyvora } from '@/context/FyvoraContext';
import { CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';
import { getFreelancerCustomMeta } from '@/utils/freelancer';

export default function CustomTemplateCategoryPage() {
  const params = useParams();
  const customCatId = typeof params?.id === 'string' ? params.id : '';
  const activeCustomCategoryObj =
    CUSTOM_TEMPLATE_CATEGORIES.find((c) => c.id === customCatId) || null;

  const {
    freelancers,
    freelancerRanks,
    isFreelancerAccount,
    freelancerChatBlockedMsg,
    showToast,
    goHome,
    setDetailFreelancer,
    setSelectedFreelancer,
    setHireMessage,
  } = useFyvora();

  const [customTemplateFilters, setCustomTemplateFilters] = useState([]);
  const [customTemplateSort, setCustomTemplateSort] = useState('rank');
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const categoryFilterRef = useRef(null);

  useEscapeKey(() => {
    if (categoryFilterOpen) setCategoryFilterOpen(false);
  });

  useOutsideDismiss(categoryFilterOpen, [
    {
      open: categoryFilterOpen,
      ref: categoryFilterRef,
      onClose: () => setCategoryFilterOpen(false),
    },
  ]);

  const toggleCustomTemplateFilter = (skillLabel) => {
    setCustomTemplateFilters((prev) =>
      prev.includes(skillLabel)
        ? prev.filter((item) => item !== skillLabel)
        : [...prev, skillLabel]
    );
  };

  const totalServiceFreelancers = useMemo(() => {
    if (!activeCustomCategoryObj) return 0;
    return freelancers.filter((f) =>
      getFreelancerCustomMeta(f).categories.includes(activeCustomCategoryObj.id)
    ).length;
  }, [freelancers, activeCustomCategoryObj]);

  const displayedCustomFreelancers = useMemo(() => {
    if (!activeCustomCategoryObj) return [];
    const list = freelancers.filter((f) => {
      const meta = getFreelancerCustomMeta(f);
      if (!meta.categories.includes(activeCustomCategoryObj.id)) {
        return false;
      }
      if (
        activeCustomCategoryObj.filters.length > 0 &&
        customTemplateFilters.length > 0
      ) {
        return customTemplateFilters.some((selectedSkill) =>
          meta.coreSkills.includes(selectedSkill)
        );
      }
      return true;
    });
    const getCost = (f) =>
      Number(
        String(f.lowestProjectCost ?? f.price ?? '99').replace(/\D/g, '') || 99
      );
    const getRank = (f) => freelancerRanks[f.id] || freelancers.length;
    return list.sort((a, b) => {
      if (customTemplateSort === 'price-asc') {
        return getCost(a) - getCost(b) || getRank(a) - getRank(b);
      }
      if (customTemplateSort === 'price-desc') {
        return getCost(b) - getCost(a) || getRank(a) - getRank(b);
      }
      return getRank(a) - getRank(b);
    });
  }, [
    freelancers,
    freelancerRanks,
    activeCustomCategoryObj,
    customTemplateFilters,
    customTemplateSort,
  ]);

  const hasActiveCustomFilter =
    customTemplateFilters.length > 0 || customTemplateSort !== 'rank';
  const activeCustomFilterSummary = [
    customTemplateFilters.length === 1
      ? customTemplateFilters[0]
      : customTemplateFilters.length > 1
        ? `${customTemplateFilters[0]} +${customTemplateFilters.length - 1}`
        : null,
    customTemplateSort === 'price-asc'
      ? 'Low to High'
      : customTemplateSort === 'price-desc'
        ? 'High to Low'
        : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleBackToCustomTemplates = () => {
    goHome('custom-template-section');
  };

  if (!activeCustomCategoryObj) {
    return (
      <main className="flex-1 py-16 px-4 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <h1 className="text-xl font-bold text-[#2f7572]">
            Custom Service Category Not Found
          </h1>
          <BackButton
            onClick={handleBackToCustomTemplates}
            label="Back to Custom Templates"
          />
        </div>
      </main>
    );
  }

  return (
    <CustomTemplatePageView
      activeCustomCategoryObj={activeCustomCategoryObj}
      categoryFilterRef={categoryFilterRef}
      categoryFilterOpen={categoryFilterOpen}
      setCategoryFilterOpen={setCategoryFilterOpen}
      hasActiveCustomFilter={hasActiveCustomFilter}
      activeCustomFilterSummary={activeCustomFilterSummary}
      customTemplateFilters={customTemplateFilters}
      setCustomTemplateFilters={setCustomTemplateFilters}
      customTemplateSort={customTemplateSort}
      setCustomTemplateSort={setCustomTemplateSort}
      toggleCustomTemplateFilter={toggleCustomTemplateFilter}
      totalServiceFreelancers={totalServiceFreelancers}
      displayedCustomFreelancers={displayedCustomFreelancers}
      freelancers={freelancers}
      freelancerRanks={freelancerRanks}
      isFreelancerAccount={isFreelancerAccount}
      freelancerChatBlockedMsg={freelancerChatBlockedMsg}
      showToast={showToast}
      goHome={handleBackToCustomTemplates}
      backLabel="Back to Custom Templates"
      setDetailFreelancer={setDetailFreelancer}
      setSelectedFreelancer={setSelectedFreelancer}
      setHireMessage={setHireMessage}
    />
  );
}

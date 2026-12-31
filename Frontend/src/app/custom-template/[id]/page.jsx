'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import CustomTemplatePageView from '@/components/store/CustomTemplatePageView';
import { useFyvora } from '@/context/FyvoraContext';
import { CUSTOM_TEMPLATE_CATEGORIES } from '@/data/categories';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';
import { apiRequest } from '@/lib/apiClient';
import { getFreelancerCustomMeta } from '@/utils/freelancer';

const PAGE_BATCH_SIZE = 10;

export default function CustomTemplateCategoryPage() {
  const params = useParams();
  const customCatId = typeof params?.id === 'string' ? params.id : '';
  const activeCustomCategoryObj =
    CUSTOM_TEMPLATE_CATEGORIES.find((c) => c.id === customCatId) || null;

  const {
    isFreelancerAccount,
    freelancerChatBlockedMsg,
    showToast,
    goHome,
    openFreelancerDetailsPage,
    openMessageFreelancer,
  } = useFyvora();

  // Server-side batch pagination (10 freelancers per batch)
  const [catFreelancers, setCatFreelancers] = useState([]);
  const [catTotal, setCatTotal] = useState(0);
  const [catHasMore, setCatHasMore] = useState(false);
  const [catLoading, setCatLoading] = useState(true);
  const [catLoadingMore, setCatLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    if (!activeCustomCategoryObj?.id) {
      setCatFreelancers([]);
      setCatTotal(0);
      setCatHasMore(false);
      setCatLoading(false);
      return;
    }
    let cancelled = false;
    setCatLoading(true);
    setCatFreelancers([]);
    apiRequest(
      `/freelancers?category=${encodeURIComponent(activeCustomCategoryObj.id)}&limit=${PAGE_BATCH_SIZE}&offset=0`,
      { skipAuthRefresh: true }
    )
      .then((res) => {
        if (cancelled) return;
        const batch = Array.isArray(res?.data?.freelancers)
          ? res.data.freelancers
          : [];
        const pag = res?.data?.pagination;
        setCatFreelancers(batch);
        setCatTotal(Number(pag?.total ?? batch.length));
        setCatHasMore(Boolean(pag?.hasMore));
      })
      .catch(() => {
        if (!cancelled) {
          setCatFreelancers([]);
          setCatTotal(0);
          setCatHasMore(false);
        }
      })
      .finally(() => {
        if (!cancelled) setCatLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCustomCategoryObj?.id]);

  const loadMoreFreelancers = useCallback(async () => {
    if (!activeCustomCategoryObj?.id || loadingMoreRef.current || !catHasMore) {
      return;
    }
    loadingMoreRef.current = true;
    setCatLoadingMore(true);
    try {
      const res = await apiRequest(
        `/freelancers?category=${encodeURIComponent(activeCustomCategoryObj.id)}&limit=${PAGE_BATCH_SIZE}&offset=${catFreelancers.length}`,
        { skipAuthRefresh: true }
      );
      const batch = Array.isArray(res?.data?.freelancers)
        ? res.data.freelancers
        : [];
      const pag = res?.data?.pagination;
      setCatFreelancers((prev) => {
        const seen = new Set(prev.map((f) => f.id));
        const next = [...prev];
        batch.forEach((f) => {
          if (f && !seen.has(f.id)) {
            seen.add(f.id);
            next.push(f);
          }
        });
        return next;
      });
      setCatTotal(Number(pag?.total ?? catTotal));
      setCatHasMore(Boolean(pag?.hasMore));
    } catch {
      showToast?.('Could not load more freelancers right now. Please try again.');
    } finally {
      loadingMoreRef.current = false;
      setCatLoadingMore(false);
    }
  }, [
    activeCustomCategoryObj?.id,
    catHasMore,
    catFreelancers.length,
    catTotal,
    showToast,
  ]);

  const [customTemplateFilters, setCustomTemplateFilters] = useState([]);
  const [customTemplateSort, setCustomTemplateSort] = useState('default');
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

  const totalServiceFreelancers = catTotal;

  const displayedCustomFreelancers = useMemo(() => {
    if (!activeCustomCategoryObj) return [];
    const list = catFreelancers.filter((f) => {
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
    return list.sort((a, b) => {
      if (customTemplateSort === 'price-asc') {
        return getCost(a) - getCost(b);
      }
      if (customTemplateSort === 'price-desc') {
        return getCost(b) - getCost(a);
      }
      return (
        (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
        (Number(b.projects) || 0) - (Number(a.projects) || 0)
      );
    });
  }, [
    catFreelancers,
    activeCustomCategoryObj,
    customTemplateFilters,
    customTemplateSort,
  ]);

  const hasActiveCustomFilter =
    customTemplateFilters.length > 0 || customTemplateSort !== 'default';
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
            label="Back to Custom Projects"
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
      isLoading={catLoading}
      isLoadingMore={catLoadingMore}
      hasMore={catHasMore}
      loadedCount={catFreelancers.length}
      onLoadMore={loadMoreFreelancers}
      isFreelancerAccount={isFreelancerAccount}
      freelancerChatBlockedMsg={freelancerChatBlockedMsg}
      showToast={showToast}
      goHome={handleBackToCustomTemplates}
      backLabel="Back to Custom Projects"
      openFreelancerDetailsPage={openFreelancerDetailsPage}
      openMessageFreelancer={openMessageFreelancer}
    />
  );
}

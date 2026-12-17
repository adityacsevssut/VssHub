'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import CategoryPageView from '@/components/store/CategoryPageView';
import { useFyvora } from '@/context/FyvoraContext';
import {
  DSA_FILTER_GROUPS,
  findStoreCategory,
  GD_TEMPLATE_TYPES,
} from '@/data/categories';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';

export default function StoreCategoryPage() {
  const params = useParams();
  const routeParam = typeof params?.id === 'string' ? params.id : '';
  const activeCategoryObj = findStoreCategory(routeParam);
  const selectedCategoryId = activeCategoryObj?.id || null;

  const {
    products,
    cart,
    wishlistedProducts,
    goHome,
    openProductPage,
    toggleWishlist,
    addToCart,
  } = useFyvora();

  const [categoryTypeFilter, setCategoryTypeFilter] = useState('all');
  const [categoryFreeOnly, setCategoryFreeOnly] = useState(false);
  const [dsaMainFilter, setDsaMainFilter] = useState('all');
  const [dsaSubFilter, setDsaSubFilter] = useState('all');
  const [dsaResourceType, setDsaResourceType] = useState('all');
  const [categoryFilterOpen, setCategoryFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('popular');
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

  const activeDsaGroup =
    selectedCategoryId === 'dsa-coding'
      ? DSA_FILTER_GROUPS.find((g) => g.id === dsaMainFilter) || null
      : null;
  const activeDsaSub = activeDsaGroup
    ? activeDsaGroup.subs.find((s) => s.id === dsaSubFilter) || null
    : null;
  const activeDsaResourceLabel =
    selectedCategoryId === 'dsa-coding' &&
    dsaMainFilter !== 'all' &&
    dsaSubFilter !== 'all' &&
    dsaResourceType !== 'all'
      ? dsaResourceType === 'notes'
        ? 'Notes'
        : 'Practice Questions'
      : null;

  const hasActiveCategoryFilter =
    (selectedCategoryId === 'resume-cv' && categoryTypeFilter !== 'all') ||
    ((selectedCategoryId === 'resume-cv' ||
      selectedCategoryId === 'ppt-templates') &&
      categoryFreeOnly) ||
    (selectedCategoryId === 'dsa-coding' && dsaMainFilter !== 'all') ||
    sortBy === 'price-asc' ||
    sortBy === 'price-desc';

  const activeGdTypeLabel =
    selectedCategoryId === 'resume-cv' && categoryTypeFilter !== 'all'
      ? GD_TEMPLATE_TYPES.find((t) => t.id === categoryTypeFilter)?.label || null
      : null;

  const activeFilterSummary = [
    activeGdTypeLabel,
    activeDsaGroup ? activeDsaGroup.label : null,
    activeDsaSub ? activeDsaSub.label : null,
    activeDsaResourceLabel,
    (selectedCategoryId === 'resume-cv' ||
      selectedCategoryId === 'ppt-templates') &&
    categoryFreeOnly
      ? 'Free'
      : null,
    sortBy === 'price-asc'
      ? 'Low to High'
      : sortBy === 'price-desc'
        ? 'High to Low'
        : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const totalCategoryItems = useMemo(() => {
    if (!selectedCategoryId) return 0;
    return products.filter((p) => p.categoryId === selectedCategoryId).length;
  }, [products, selectedCategoryId]);

  const displayedProducts = useMemo(() => {
    if (!selectedCategoryId) return [];
    let list = products.filter((p) => p.categoryId === selectedCategoryId);

    if (selectedCategoryId === 'resume-cv' && categoryTypeFilter !== 'all') {
      list = list.filter((p) => p.subType === categoryTypeFilter);
    }
    if (
      (selectedCategoryId === 'resume-cv' ||
        selectedCategoryId === 'ppt-templates') &&
      categoryFreeOnly
    ) {
      list = list.filter((p) => Number(p.price) === 0);
    }
    if (selectedCategoryId === 'dsa-coding' && dsaMainFilter !== 'all') {
      list = list.filter((p) => {
        const groupTags = p.topics?.[dsaMainFilter];
        if (!Array.isArray(groupTags) || groupTags.length === 0) return false;
        if (dsaSubFilter !== 'all' && !groupTags.includes(dsaSubFilter)) {
          return false;
        }
        if (dsaSubFilter !== 'all' && dsaResourceType !== 'all') {
          const pType =
            p.resourceType || (p.notesDetails ? 'notes' : 'practice');
          if (pType !== dsaResourceType) return false;
        }
        return true;
      });
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => b.reviews - a.reviews);
    }

    return list;
  }, [
    products,
    selectedCategoryId,
    categoryTypeFilter,
    categoryFreeOnly,
    dsaMainFilter,
    dsaSubFilter,
    dsaResourceType,
    sortBy,
  ]);

  const handleBackToStore = () => {
    goHome('services-section');
  };

  if (!activeCategoryObj) {
    return (
      <main className="flex-1 py-16 px-4 text-center">
        <div className="max-w-md mx-auto space-y-4">
          <h1 className="text-xl font-bold text-[#2f7572]">
            Store Category Not Found
          </h1>
          <BackButton onClick={handleBackToStore} label="Back to Store" />
        </div>
      </main>
    );
  }

  return (
    <CategoryPageView
      activeCategoryObj={activeCategoryObj}
      selectedCategoryId={selectedCategoryId}
      categoryFilterRef={categoryFilterRef}
      categoryFilterOpen={categoryFilterOpen}
      setCategoryFilterOpen={setCategoryFilterOpen}
      hasActiveCategoryFilter={hasActiveCategoryFilter}
      activeFilterSummary={activeFilterSummary}
      categoryTypeFilter={categoryTypeFilter}
      setCategoryTypeFilter={setCategoryTypeFilter}
      categoryFreeOnly={categoryFreeOnly}
      setCategoryFreeOnly={setCategoryFreeOnly}
      dsaMainFilter={dsaMainFilter}
      setDsaMainFilter={setDsaMainFilter}
      dsaSubFilter={dsaSubFilter}
      setDsaSubFilter={setDsaSubFilter}
      dsaResourceType={dsaResourceType}
      setDsaResourceType={setDsaResourceType}
      sortBy={sortBy}
      setSortBy={setSortBy}
      totalCategoryItems={totalCategoryItems}
      displayedProducts={displayedProducts}
      cart={cart}
      wishlistedProducts={wishlistedProducts}
      goHome={handleBackToStore}
      backLabel="Back to Store"
      openProductPage={openProductPage}
      toggleWishlist={toggleWishlist}
      addToCart={addToCart}
    />
  );
}

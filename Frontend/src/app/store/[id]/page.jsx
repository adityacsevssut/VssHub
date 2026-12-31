'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import BackButton from '@/components/common/BackButton';
import CategoryPageView from '@/components/store/CategoryPageView';
import { useFyvora } from '@/context/FyvoraContext';
import {
  AI_PRODUCT_TYPES,
  DSA_FILTER_GROUPS,
  findStoreCategory,
  GD_TEMPLATE_TYPES,
  PORTFOLIO_UI_TYPES,
} from '@/data/categories';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';
import { apiRequest } from '@/lib/apiClient';

const PAGE_BATCH_SIZE = 10;

export default function StoreCategoryPage() {
  const params = useParams();
  const routeParam = typeof params?.id === 'string' ? params.id : '';
  const activeCategoryObj = findStoreCategory(routeParam);
  const selectedCategoryId = activeCategoryObj?.id || null;

  const {
    cart,
    purchasedProductIds,
    wishlistedProducts,
    goHome,
    openProductPage,
    toggleWishlist,
    addToCart,
    showToast,
  } = useFyvora();

  // Server-side batch pagination (10 items per batch)
  const [catProducts, setCatProducts] = useState([]);
  const [catTotal, setCatTotal] = useState(0);
  const [catHasMore, setCatHasMore] = useState(false);
  const [catLoading, setCatLoading] = useState(true);
  const [catLoadingMore, setCatLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    if (!selectedCategoryId) {
      setCatProducts([]);
      setCatTotal(0);
      setCatHasMore(false);
      setCatLoading(false);
      return;
    }
    let cancelled = false;
    setCatLoading(true);
    setCatProducts([]);
    apiRequest(
      `/products?category=${encodeURIComponent(selectedCategoryId)}&limit=${PAGE_BATCH_SIZE}&offset=0`,
      { skipAuthRefresh: true }
    )
      .then((res) => {
        if (cancelled) return;
        const batch = Array.isArray(res?.data?.products)
          ? res.data.products
          : [];
        const pag = res?.data?.pagination;
        setCatProducts(batch);
        setCatTotal(Number(pag?.total ?? batch.length));
        setCatHasMore(Boolean(pag?.hasMore));
      })
      .catch(() => {
        if (!cancelled) {
          setCatProducts([]);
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
  }, [selectedCategoryId]);

  const loadMoreProducts = useCallback(async () => {
    if (!selectedCategoryId || loadingMoreRef.current || !catHasMore) return;
    loadingMoreRef.current = true;
    setCatLoadingMore(true);
    try {
      const res = await apiRequest(
        `/products?category=${encodeURIComponent(selectedCategoryId)}&limit=${PAGE_BATCH_SIZE}&offset=${catProducts.length}`,
        { skipAuthRefresh: true }
      );
      const batch = Array.isArray(res?.data?.products)
        ? res.data.products
        : [];
      const pag = res?.data?.pagination;
      setCatProducts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev];
        batch.forEach((p) => {
          if (p && !seen.has(p.id)) {
            seen.add(p.id);
            next.push(p);
          }
        });
        return next;
      });
      setCatTotal(Number(pag?.total ?? catTotal));
      setCatHasMore(Boolean(pag?.hasMore));
    } catch {
      showToast?.('Could not load more products right now. Please try again.');
    } finally {
      loadingMoreRef.current = false;
      setCatLoadingMore(false);
    }
  }, [selectedCategoryId, catHasMore, catProducts.length, catTotal, showToast]);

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
    ((selectedCategoryId === 'resume-cv' ||
      selectedCategoryId === 'ai-products' ||
      selectedCategoryId === 'personal-portfolio') &&
      categoryTypeFilter !== 'all') ||
    categoryFreeOnly ||
    (selectedCategoryId === 'dsa-coding' && dsaMainFilter !== 'all') ||
    sortBy === 'price-asc' ||
    sortBy === 'price-desc';

  const activeSubTypeLabel =
    categoryTypeFilter !== 'all'
      ? selectedCategoryId === 'resume-cv'
        ? GD_TEMPLATE_TYPES.find((t) => t.id === categoryTypeFilter)?.label || null
        : selectedCategoryId === 'ai-products'
          ? AI_PRODUCT_TYPES.find((t) => t.id === categoryTypeFilter)?.label || null
          : selectedCategoryId === 'personal-portfolio'
            ? PORTFOLIO_UI_TYPES.find((t) => t.id === categoryTypeFilter)?.label || null
            : null
      : null;

  const activeFilterSummary = [
    activeSubTypeLabel,
    activeDsaGroup ? activeDsaGroup.label : null,
    activeDsaSub ? activeDsaSub.label : null,
    activeDsaResourceLabel,
    categoryFreeOnly ? 'Free' : null,
    sortBy === 'price-asc'
      ? 'Low to High'
      : sortBy === 'price-desc'
        ? 'High to Low'
        : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const totalCategoryItems = catTotal;

  const displayedProducts = useMemo(() => {
    if (!selectedCategoryId) return [];
    let list = [...catProducts];

    if (
      (selectedCategoryId === 'resume-cv' ||
        selectedCategoryId === 'ai-products' ||
        selectedCategoryId === 'personal-portfolio') &&
      categoryTypeFilter !== 'all'
    ) {
      list = list.filter(
        (p) => (p.subType || p.subDomain) === categoryTypeFilter
      );
    }
    if (categoryFreeOnly) {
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
    catProducts,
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
      isLoading={catLoading}
      isLoadingMore={catLoadingMore}
      hasMore={catHasMore}
      loadedCount={catProducts.length}
      onLoadMore={loadMoreProducts}
      cart={cart}
      purchasedProductIds={purchasedProductIds}
      wishlistedProducts={wishlistedProducts}
      goHome={handleBackToStore}
      backLabel="Back to Store"
      openProductPage={openProductPage}
      toggleWishlist={toggleWishlist}
      addToCart={addToCart}
    />
  );
}

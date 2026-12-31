'use client';

import React from 'react';
import {
  ChevronRight,
  ExternalLink,
  Heart,
  Layers,
  Loader2,
  Plus,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import ProtectedImage from '@/components/common/ProtectedImage';
import { ProductGridCardSkeleton } from '@/components/common/SkeletonCards';
import {
  AI_PRODUCT_TYPES,
  DSA_FILTER_GROUPS,
  GD_TEMPLATE_TYPES,
  PORTFOLIO_UI_TYPES,
} from '@/data/categories';

const EMPTY_CATEGORY_TEXT = {
  'resume-cv': 'This GD template collection will be available very shortly.',
  'personal-portfolio':
    'This portfolio & UI templates collection will be available very shortly.',
  'dsa-coding': 'This DSA & coding resource will be available very shortly.',
  'ai-products': 'This AI products collection will be available very shortly.',
};

export default function CategoryPageView({
  activeCategoryObj,
  selectedCategoryId,
  categoryFilterRef,
  categoryFilterOpen,
  setCategoryFilterOpen,
  hasActiveCategoryFilter,
  activeFilterSummary,
  categoryTypeFilter,
  setCategoryTypeFilter,
  categoryFreeOnly,
  setCategoryFreeOnly,
  dsaMainFilter,
  setDsaMainFilter,
  dsaSubFilter,
  setDsaSubFilter,
  dsaResourceType,
  setDsaResourceType,
  sortBy,
  setSortBy,
  totalCategoryItems = 0,
  displayedProducts,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  loadedCount = 0,
  onLoadMore,
  cart = [],
  purchasedProductIds = [],
  wishlistedProducts,
  goHome,
  backLabel = 'Back to Home',
  openProductPage,
  toggleWishlist,
  addToCart,
}) {
  const resetCategoryFilters = () => {
    setCategoryTypeFilter('all');
    setCategoryFreeOnly(false);
    setDsaMainFilter('all');
    setDsaSubFilter('all');
    setDsaResourceType('all');
    setSortBy('popular');
    setCategoryFilterOpen(false);
  };

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Classic Page Header */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton
            onClick={() => goHome()}
            label={backLabel}
            variant="box"
            className="mb-4"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                Pre-Customised Templates
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                {activeCategoryObj.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                {activeCategoryObj.shortDesc}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572] shrink-0">
              <Layers className="w-3.5 h-3.5" />
              <span>
                {totalCategoryItems}{' '}
                {totalCategoryItems === 1 ? 'Template' : 'Templates'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Single Unified Filter Control */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {totalCategoryItems > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 pb-4 border-b border-[#e5eeee]">
          <div className="relative" ref={categoryFilterRef}>
            <button
              type="button"
              onClick={() => setCategoryFilterOpen((v) => !v)}
              aria-expanded={categoryFilterOpen}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-colors ${
                hasActiveCategoryFilter
                  ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                  : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 text-[#2f7572]" />
              <span>Filter</span>
              {hasActiveCategoryFilter && activeFilterSummary && (
                <span className="text-[11px] font-medium text-[#2f7572]">
                  · {activeFilterSummary}
                </span>
              )}
            </button>

            {categoryFilterOpen && (
              <div
                className={`absolute left-0 top-full mt-2 ${
                  selectedCategoryId === 'dsa-coding' ||
                  selectedCategoryId === 'resume-cv' ||
                  selectedCategoryId === 'ai-products'
                    ? 'w-80 sm:w-96 max-h-[75vh] overflow-y-auto thin-scrollbar'
                    : 'w-72'
                } max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-[#dceae8] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.18)] p-4 z-30 space-y-4`}
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Filter Options
                  </span>
                  <button
                    type="button"
                    onClick={resetCategoryFilters}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      !hasActiveCategoryFilter
                        ? 'bg-[#2f7572] text-white'
                        : 'bg-[#ebf6f5] text-[#2f7572] hover:bg-[#dceae8]'
                    }`}
                  >
                    Show All
                  </button>
                </div>

                {selectedCategoryId === 'dsa-coding' && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Topics & Stacks
                    </p>
                    <div className="space-y-1.5">
                      {DSA_FILTER_GROUPS.map((group) => {
                        const isMainActive = dsaMainFilter === group.id;
                        return (
                          <div
                            key={group.id}
                            className={`rounded-xl border transition-colors ${
                              isMainActive
                                ? 'border-[#5cbdb9] bg-[#f7fbfb]'
                                : 'border-[#e5eeee] bg-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (isMainActive) {
                                  setDsaMainFilter('all');
                                  setDsaSubFilter('all');
                                  setDsaResourceType('all');
                                } else {
                                  setDsaMainFilter(group.id);
                                  setDsaSubFilter('all');
                                  setDsaResourceType('all');
                                }
                              }}
                              aria-expanded={isMainActive}
                              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-semibold text-slate-800 hover:text-[#2f7572]"
                            >
                              <span
                                className={isMainActive ? 'text-[#2f7572]' : ''}
                              >
                                {group.label}
                              </span>
                              <ChevronRight
                                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                                  isMainActive
                                    ? 'rotate-90 text-[#2f7572]'
                                    : 'text-slate-400'
                                }`}
                              />
                            </button>
                            {isMainActive && (
                              <div className="px-3 pb-3 pt-1.5 border-t border-[#e5eeee]/70 space-y-2.5">
                                <div className="flex flex-wrap gap-1.5">
                                  {group.subs.map((sub) => {
                                    const isSubActive = dsaSubFilter === sub.id;
                                    return (
                                      <button
                                        key={sub.id}
                                        type="button"
                                        onClick={() => {
                                          if (isSubActive) {
                                            setDsaSubFilter('all');
                                            setDsaResourceType('all');
                                          } else {
                                            setDsaSubFilter(sub.id);
                                          }
                                        }}
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                                          isSubActive
                                            ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                            : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                                        }`}
                                      >
                                        {sub.label}
                                      </button>
                                    );
                                  })}
                                </div>

                                {dsaSubFilter !== 'all' && (
                                  <div className="pt-2 border-t border-[#dceae8]">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                                      Choose Resource Type
                                    </p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                      {[
                                        {
                                          id: 'practice',
                                          label: 'Practice Questions',
                                        },
                                        { id: 'notes', label: 'Notes' },
                                      ].map((opt) => {
                                        const isTypeActive =
                                          dsaResourceType === opt.id;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() =>
                                              setDsaResourceType((prev) =>
                                                prev === opt.id ? 'all' : opt.id
                                              )
                                            }
                                            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                                              isTypeActive
                                                ? 'bg-[#fbe3e8] border-[#f3c6d0] text-[#2f7572]'
                                                : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedCategoryId === 'resume-cv' && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Template Category
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {GD_TEMPLATE_TYPES.map((t) => {
                        const isActive = categoryTypeFilter === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() =>
                              setCategoryTypeFilter((prev) =>
                                prev === t.id ? 'all' : t.id
                              )
                            }
                            className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                              isActive
                                ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedCategoryId === 'personal-portfolio' && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Subcategory
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {PORTFOLIO_UI_TYPES.map((t) => {
                        const isActive = categoryTypeFilter === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() =>
                              setCategoryTypeFilter((prev) =>
                                prev === t.id ? 'all' : t.id
                              )
                            }
                            className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                              isActive
                                ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedCategoryId === 'ai-products' && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      AI Subcategory
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {AI_PRODUCT_TYPES.map((t) => {
                        const isActive = categoryTypeFilter === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() =>
                              setCategoryTypeFilter((prev) =>
                                prev === t.id ? 'all' : t.id
                              )
                            }
                            className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                              isActive
                                ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Price
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'price-asc', label: 'Low to High' },
                      { id: 'price-desc', label: 'High to Low' },
                    ].map((lvl) => {
                      const isActive = sortBy === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() =>
                            setSortBy((prev) =>
                              prev === lvl.id ? 'popular' : lvl.id
                            )
                          }
                          className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                            isActive
                              ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                              : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setCategoryFreeOnly((prev) => !prev)}
                      className={`col-span-2 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                        categoryFreeOnly
                          ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                          : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9]'
                      }`}
                    >
                      Free
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {hasActiveCategoryFilter && (
            <button
              type="button"
              onClick={resetCategoryFilters}
              className="px-3.5 py-1.5 rounded-full bg-white border border-[#dceae8] hover:border-[#5cbdb9] text-xs font-semibold text-[#2f7572] transition-colors"
            >
            Show All
            </button>
          )}
        </div>
        )}

        {/* 2-Column Mobile / 4-Column Desktop Product Cards */}
        {isLoading ? null : totalCategoryItems === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl px-6 py-16 sm:py-20 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#f4f9f8] border border-[#dceae8] text-[#2f7572] flex items-center justify-center">
              <Layers className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {EMPTY_CATEGORY_TEXT[selectedCategoryId] ||
                  `This ${activeCategoryObj.name} item will be available very shortly.`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Check back soon for new student-ready templates and resources in this category.
              </p>
            </div>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl px-6 py-16 text-center space-y-3">
            <p className="text-base font-bold text-slate-900">
              {categoryFreeOnly
                ? 'No free resources available in this filter yet.'
                : 'No items match your current filter.'}
            </p>
            <button
              type="button"
              onClick={resetCategoryFilters}
              className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            className={
              selectedCategoryId === 'personal-portfolio'
                ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5'
                : 'grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5'
            }
          >
            {displayedProducts.map((item) => {
              const isPortfolioCard =
                selectedCategoryId === 'personal-portfolio';
              const isFreeItem = Number(item.price) === 0;
              const discountPct =
                !isFreeItem && item.originalPrice > item.price
                  ? Math.round(
                      ((item.originalPrice - item.price) / item.originalPrice) *
                        100
                    )
                  : 0;
              const couponPrice = isFreeItem
                ? 0
                : Math.max(1, Math.round(item.price * 0.9));
              const isSaved = !!wishlistedProducts[item.id];
              const isInCart = cart.some((c) => c.id === item.id);
              const isPurchased = purchasedProductIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="group bg-white border border-[#e5eeee] rounded-2xl overflow-hidden flex flex-col hover:border-[#5cbdb9] shadow-[0_6px_20px_-14px_rgba(15,23,42,0.12)] transition-all"
                >
                  <div
                    onClick={() => openProductPage(item)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative aspect-[4/3] overflow-hidden cursor-pointer protected-media ${
                      selectedCategoryId === 'dsa-coding'
                        ? 'bg-white p-2 sm:p-2.5 border-b border-[#edf4f3]'
                        : 'bg-[#f8fbfb]'
                    }`}
                  >
                    <ProtectedImage
                      src={item.image}
                      alt={item.title}
                      className={`w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300 ${
                        selectedCategoryId === 'dsa-coding' ? 'rounded-md' : ''
                      }`}
                    />
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-white/95 text-slate-800 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide border border-slate-100 shadow-sm">
                      {item.badge}
                    </span>
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 border border-slate-100 shadow-sm text-[10px] sm:text-[11px] font-semibold text-slate-800">
                      <span>{item.rating}</span>
                      <Star className="w-3 h-3 fill-[#2f7572] text-[#2f7572]" />
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-500 font-medium">
                        {item.reviews}
                      </span>
                    </span>
                  </div>

                  <div
                    className={`${
                      isPortfolioCard
                        ? 'p-2.5 sm:p-3 gap-1.5'
                        : 'p-2.5 sm:p-3 gap-1.5'
                    } flex-1 flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <h3
                          onClick={() => openProductPage(item)}
                          className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-1 hover:text-[#2f7572] cursor-pointer"
                        >
                          {item.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(item)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save item'}
                          className="shrink-0 p-0.5 text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isSaved ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                            strokeWidth={1.8}
                          />
                        </button>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 truncate mt-0.5">
                        {item.format}
                      </p>
                    </div>

                    <div className="space-y-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        {isFreeItem ? (
                          <button
                            type="button"
                            onClick={() => openProductPage(item)}
                            className="flex-1 h-7 sm:h-8 px-4 rounded-full bg-[#ebf6f5] hover:bg-[#dcefed] border border-[#cde4e1] hover:border-[#2f7572] text-xs font-bold text-[#2f7572] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <span>Free</span>
                          </button>
                        ) : (
                          <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
                            <span className="text-sm sm:text-base font-bold text-slate-900">
                              ₹{item.price}
                            </span>
                            {item.originalPrice > item.price && (
                              <span className="text-[11px] sm:text-xs text-slate-400 line-through">
                                ₹{item.originalPrice}
                              </span>
                            )}
                            {discountPct > 0 && (
                              <span className="text-[11px] sm:text-xs font-semibold text-[#2f7572]">
                                {discountPct}% OFF
                              </span>
                            )}
                          </div>
                        )}

                        {((isPortfolioCard && item.demoUrl) || !isFreeItem) && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isPortfolioCard && item.demoUrl && (
                            <a
                              href={item.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="h-8 sm:h-9 px-3 rounded-full border border-[#cde4e1] hover:border-[#2f7572] bg-[#fafdfd] text-[11px] font-semibold text-[#2f7572] inline-flex items-center gap-1 transition-colors shrink-0"
                            >
                              <span>Live Preview</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}

                          {!isFreeItem && (
                            isPurchased ? (
                              <button
                                type="button"
                                onClick={() => openProductPage(item)}
                                className="h-7 px-2.5 sm:px-3 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-[10px] sm:text-[11px] font-semibold text-white inline-flex items-center shrink-0 transition-colors cursor-pointer"
                              >
                                <span>Purchased</span>
                              </button>
                            ) : isInCart ? (
                              <span className="h-7 px-2.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[10px] sm:text-[11px] font-semibold text-[#2f7572] inline-flex items-center shrink-0">
                                Added to bag
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(item)}
                                aria-label={`Add ${item.title} to cart`}
                                title="Add to Cart"
                                className="w-7 h-7 rounded-full bg-[#ebf6f5] hover:bg-[#fbe3e8] text-[#2f7572] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>
                        )}
                      </div>

                      {!isFreeItem && !isPurchased && (
                        <p className="text-[10px] sm:text-xs text-slate-600 leading-tight">
                          <span className="font-semibold text-[#2f7572]">
                            Get At
                          </span>{' '}
                          <span className="font-bold text-slate-900">
                            ₹{couponPrice}
                          </span>{' '}
                          with coupon
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {isLoadingMore &&
              [0, 1, 2, 3].map((n) => <ProductGridCardSkeleton key={`more-skel-${n}`} />)}
          </div>
        )}

        {isLoading && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
              <ProductGridCardSkeleton key={`init-skel-${n}`} />
            ))}
          </div>
        )}

        {!isLoading && hasMore && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => onLoadMore?.()}
              className="px-6 py-2.5 rounded-md bg-[#1f4f4d] hover:bg-[#173d3b] border border-[#183d3b] text-white text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.16)] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isLoadingMore
                  ? 'Loading More Products...'
                  : `Load More Products (${Math.max(0, totalCategoryItems - loadedCount)} remaining)`}
              </span>
            </button>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {loadedCount} of {totalCategoryItems} items
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

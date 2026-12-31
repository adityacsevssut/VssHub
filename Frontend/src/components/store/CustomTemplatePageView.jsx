'use client';

import React from 'react';
import { Check, Loader2, SlidersHorizontal, Users } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import FreelancerCard from '@/components/common/FreelancerCard';
import { FreelancerGigCardSkeleton } from '@/components/common/SkeletonCards';

const EMPTY_CUSTOM_TEXT = {
  'graphic-design': 'This graphic design service will be available very shortly.',
  'website-design': 'This website design service will be available very shortly.',
  'video-editing': 'This video editing service will be available very shortly.',
  'ai-models': 'This AI model service will be available very shortly.',
  'app-development': 'This app development service will be available very shortly.',
};

export default function CustomTemplatePageView({
  activeCustomCategoryObj,
  categoryFilterRef,
  categoryFilterOpen,
  setCategoryFilterOpen,
  hasActiveCustomFilter,
  activeCustomFilterSummary,
  customTemplateFilters,
  setCustomTemplateFilters,
  customTemplateSort,
  setCustomTemplateSort,
  toggleCustomTemplateFilter,
  totalServiceFreelancers = 0,
  displayedCustomFreelancers,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  loadedCount = 0,
  onLoadMore,
  isFreelancerAccount = false,
  freelancerChatBlockedMsg = "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.",
  showToast,
  goHome,
  backLabel = 'Back to Home',
  openFreelancerDetailsPage,
  openMessageFreelancer,
}) {
  const resetCustomFilters = () => {
    setCustomTemplateFilters([]);
    setCustomTemplateSort('default');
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
                Custom Projects
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                {activeCustomCategoryObj.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                {activeCustomCategoryObj.shortDesc}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572] shrink-0">
              <Users className="w-3.5 h-3.5" />
              <span>
                {totalServiceFreelancers}{' '}
                {totalServiceFreelancers === 1 ? 'Freelancer' : 'Freelancers'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Single Unified Filter Control */}
        {totalServiceFreelancers > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 pb-4 border-b border-[#e5eeee]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative" ref={categoryFilterRef}>
              <button
                type="button"
                onClick={() => setCategoryFilterOpen((v) => !v)}
                aria-expanded={categoryFilterOpen}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-colors ${
                  hasActiveCustomFilter
                    ? 'bg-[#ebf6f5] border-[#5cbdb9] text-[#2f7572]'
                    : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#2f7572]" />
                <span>Filter</span>
                {hasActiveCustomFilter && activeCustomFilterSummary && (
                  <span className="text-[11px] font-medium text-[#2f7572]">
                    · {activeCustomFilterSummary}
                  </span>
                )}
              </button>

              {categoryFilterOpen && (
                <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] max-h-[75vh] overflow-y-auto thin-scrollbar rounded-2xl bg-white border border-[#dceae8] shadow-[0_18px_40px_-14px_rgba(15,23,42,0.18)] p-4 z-30 space-y-4">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Filter Options
                    </span>
                    <button
                      type="button"
                      onClick={resetCustomFilters}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                        !hasActiveCustomFilter
                          ? 'bg-[#2f7572] text-white'
                          : 'bg-[#ebf6f5] text-[#2f7572] hover:bg-[#dceae8]'
                      }`}
                    >
                      Show All
                    </button>
                  </div>

                  {activeCustomCategoryObj.filters.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Specialty (Multiple)
                        </p>
                        {customTemplateFilters.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setCustomTemplateFilters([])}
                            className="text-[11px] font-semibold text-[#2f7572] hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeCustomCategoryObj.filters.map((filterLabel) => {
                          const isSelected =
                            customTemplateFilters.includes(filterLabel);
                          return (
                            <button
                              key={filterLabel}
                              type="button"
                              onClick={() =>
                                toggleCustomTemplateFilter(filterLabel)
                              }
                              aria-pressed={isSelected}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                isSelected
                                  ? 'bg-[#2f7572] border-[#2f7572] text-white'
                                  : 'bg-white border-[#dceae8] text-slate-700 hover:border-[#5cbdb9] hover:text-[#2f7572]'
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{filterLabel}</span>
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
                        const isActive = customTemplateSort === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() =>
                              setCustomTemplateSort((prev) =>
                                prev === lvl.id ? 'default' : lvl.id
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
                    </div>
                  </div>
                </div>
              )}
            </div>

            {hasActiveCustomFilter && (
              <button
                type="button"
                onClick={resetCustomFilters}
                className="px-3.5 py-1.5 rounded-full bg-white border border-[#dceae8] hover:border-[#5cbdb9] text-xs font-semibold text-[#2f7572] transition-colors"
              >
                Show All
              </button>
            )}
          </div>

          <span className="text-xs text-slate-500">
            {displayedCustomFreelancers.length}{' '}
            {displayedCustomFreelancers.length === 1
              ? 'freelancer'
              : 'freelancers'}
          </span>
        </div>
        )}

        {/* Classic Freelancer Cards Grid */}
        {isLoading ? null : totalServiceFreelancers === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl px-6 py-16 sm:py-20 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#f4f9f8] border border-[#dceae8] text-[#2f7572] flex items-center justify-center">
              <Users className="w-5 h-5" strokeWidth={1.8} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {EMPTY_CUSTOM_TEXT[activeCustomCategoryObj.id] ||
                  `This ${activeCustomCategoryObj.name} service will be available very shortly.`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Campus freelancers are setting up profiles in this domain. Check back soon to request a custom project.
              </p>
            </div>
          </div>
        ) : displayedCustomFreelancers.length === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-2xl px-6 py-16 text-center space-y-3">
            <p className="text-base font-bold text-slate-900">
              No freelancers match your selected filter yet.
            </p>
            {hasActiveCustomFilter && (
              <button
                type="button"
                onClick={resetCustomFilters}
                className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Show All Freelancers
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              displayedCustomFreelancers.length === 1
                ? 'grid-cols-1 sm:max-w-sm'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {displayedCustomFreelancers.map((f) => {
              return (
                <div key={f.id} className="w-full">
                  <FreelancerCard
                    freelancer={f}
                    isFreelancerAccount={isFreelancerAccount}
                    highlightedSkills={customTemplateFilters}
                    variant="extended"
                    activeCategoryId={activeCustomCategoryObj.id}
                    onMessage={(target) => openMessageFreelancer?.(target)}
                    onBlockedClick={() => {
                      showToast?.(freelancerChatBlockedMsg);
                    }}
                    onDetails={openFreelancerDetailsPage}
                  />
                </div>
              );
            })}
            {isLoadingMore &&
              [0, 1, 2].map((n) => (
                <FreelancerGigCardSkeleton key={`more-fl-skel-${n}`} />
              ))}
          </div>
        )}

        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <FreelancerGigCardSkeleton key={`init-fl-skel-${n}`} />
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
                  ? 'Loading More Freelancers...'
                  : `Load More Freelancers (${Math.max(0, totalServiceFreelancers - loadedCount)} remaining)`}
              </span>
            </button>
            <p className="text-xs text-slate-500 tabular-nums">
              Showing {loadedCount} of {totalServiceFreelancers} freelancers
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

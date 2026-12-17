'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Lock,
  MessageSquare,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import { getFreelancerCustomMeta, parseHostelInfo } from '@/utils/freelancer';

const EMPTY_CUSTOM_TEXT = {
  'graphic-design': 'Graphic designers joining soon.',
  'website-design': 'Website developers joining soon.',
  'video-editing': 'Video editors joining soon.',
  'placement-mentorship': 'Placement mentors joining soon.',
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
  freelancers,
  freelancerRanks,
  isFreelancerAccount = false,
  freelancerChatBlockedMsg = "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.",
  showToast,
  goHome,
  backLabel = 'Back to Home',
  setDetailFreelancer,
  setSelectedFreelancer,
  setHireMessage,
}) {
  const [blockedAlertOpen, setBlockedAlertOpen] = useState(false);

  const resetCustomFilters = () => {
    setCustomTemplateFilters([]);
    setCustomTemplateSort('rank');
    setCategoryFilterOpen(false);
  };

  return (
    <main className="flex-1 pb-16">
      {/* Header Banner (Flush to Top, matching Store Category pages) */}
      <div className="bg-[#ebf6f5] border-b border-[#dceae8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          <BackButton onClick={() => goHome()} label={backLabel} className="mb-4" />

          <div>
            <h1 className="text-xl sm:text-3xl font-bold uppercase tracking-wider text-[#2f7572]">
              {activeCustomCategoryObj.name}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
              {activeCustomCategoryObj.shortDesc}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-7">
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
                                prev === lvl.id ? 'rank' : lvl.id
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

        {/* Classic Freelancer Cards Grid */}
        {totalServiceFreelancers === 0 ? (
          <EmptyPageNotice
            image={activeCustomCategoryObj.image}
            imageAlt={activeCustomCategoryObj.name}
            text={
              EMPTY_CUSTOM_TEXT[activeCustomCategoryObj.id] ||
              `${activeCustomCategoryObj.name} onboarding soon.`
            }
          />
        ) : displayedCustomFreelancers.length === 0 ? (
          <div className="text-center py-16 border border-[#e5eeee] rounded-xl bg-[#fafdfd]">
            <p className="text-base font-semibold text-slate-800">
              No freelancers match your selected filter yet.
            </p>
            {hasActiveCustomFilter && (
              <button
                type="button"
                onClick={resetCustomFilters}
                className="mt-4 px-5 py-2 rounded-full bg-[#fbe3e8] text-[#2f7572] text-sm font-semibold"
              >
                Show All Freelancers
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {displayedCustomFreelancers.map((f) => {
              const rank = freelancerRanks[f.id] || freelancers.length;
              const parsedHostel = parseHostelInfo(f.hostel);
              const collegeName = f.college || parsedHostel.hall;
              const lowestCostDigits = String(
                f.lowestProjectCost ?? f.price ?? '99'
              ).replace(/\D/g, '');
              const lowestCostLabel = `₹${lowestCostDigits || '99'}`;
              const meta = getFreelancerCustomMeta(f);
              const categorySpecificSkills =
                activeCustomCategoryObj.filters.length > 0
                  ? meta.coreSkills.filter((skill) =>
                      activeCustomCategoryObj.filters.includes(skill)
                    )
                  : meta.coreSkills;
              const displayCoreSkills =
                categorySpecificSkills.length > 0
                  ? categorySpecificSkills
                  : meta.coreSkills;

              return (
                <div
                  key={f.id}
                  className="group bg-white border border-[#dceae8] hover:border-[#5cbdb9] rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_10px_28px_-20px_rgba(47,117,114,0.28)] hover:shadow-[0_18px_38px_-18px_rgba(47,117,114,0.36)] hover:-translate-y-0.5 transition-all duration-200"
                >
                  {/* Top Studio Header Band */}
                  <div className="px-5 pt-4 pb-4 bg-gradient-to-br from-[#f3faf9] via-[#fafdfd] to-[#fdf5f7]/75 border-b border-[#e7f1ef]">
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2f7572]">
                        <Star className="w-3.5 h-3.5 fill-[#5cbdb9] text-[#5cbdb9]" />
                        <span>{Number(f.rating).toFixed(1)}</span>
                        <span className="text-slate-400 font-normal">
                          · {f.projects} projects
                        </span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#d6e8e5] text-[11px] font-bold text-[#2f7572] tabular-nums shadow-sm">
                        #{rank}/{freelancers.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="relative shrink-0 p-[2px] rounded-full bg-gradient-to-tr from-[#5cbdb9] via-[#9dd9d6] to-[#f7cfd8]">
                        {f.avatar ? (
                          <img
                            src={f.avatar}
                            alt={f.name}
                            className="w-14 h-14 rounded-full object-cover ring-2 ring-white"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-[#ebf6f5] text-[#2f7572] font-bold text-base flex items-center justify-center ring-2 ring-white">
                            {(f.name?.trim()?.[0] || 'F').toUpperCase()}
                          </div>
                        )}
                        <span
                          title={f.status}
                          className={`absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full ring-2 ring-white ${
                            f.status === 'On Campus'
                              ? 'bg-emerald-500'
                              : 'bg-[#5cbdb9]'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-bold tracking-tight text-slate-900 truncate">
                          {f.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#2f7572] truncate mt-0.5">
                          {f.role}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 truncate mt-1">
                          {f.branch} · {collegeName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Middle Body + Classic Recessed Price Bar + Two Actions */}
                  <div className="p-5 pt-4 flex-1 flex flex-col justify-between gap-4">
                    {displayCoreSkills.length > 0 && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 mb-2">
                          Core Specialties
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {displayCoreSkills.map((skill) => {
                            const isHighlighted =
                              customTemplateFilters.includes(skill);
                            return (
                              <span
                                key={skill}
                                className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                                  isHighlighted
                                    ? 'border-[#5cbdb9] bg-[#ebf6f5] text-[#2f7572] font-semibold'
                                    : 'border-[#e4eeec] bg-[#f9fcfc] text-slate-700 font-medium'
                                }`}
                              >
                                {skill}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-3.5 pt-1">
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#f6fbfa] border border-[#e3efed] flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="block text-[11px] font-medium text-slate-500">
                            Starting From
                          </span>
                          {parsedHostel.responseTime && (
                            <span className="block text-[10px] text-slate-400">
                              Replies in {parsedHostel.responseTime}
                            </span>
                          )}
                        </div>
                        <span className="text-base font-bold tracking-tight text-[#2f7572] tabular-nums shrink-0">
                          {lowestCostLabel}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {isFreelancerAccount ? (
                          <button
                            type="button"
                            aria-disabled="true"
                            title="Blocked for Freelancer accounts"
                            onClick={() => {
                              setBlockedAlertOpen(true);
                              showToast?.(freelancerChatBlockedMsg);
                            }}
                            className="py-2.5 px-3.5 rounded-full border border-slate-200 bg-slate-100 hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>Blocked</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setHireMessage('');
                              setSelectedFreelancer(f);
                            }}
                            className="py-2.5 px-3.5 rounded-full border border-[#2f7572]/35 bg-white hover:bg-[#2f7572] hover:border-[#2f7572] hover:text-white text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            <span>Message</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailFreelancer(f)}
                          className="py-2.5 px-3.5 rounded-full bg-[#fbe3e8] hover:bg-[#f5cdd7] border border-[#f2c4cf] text-[#2f7572] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-all cursor-pointer"
                        >
                          <span>Details</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-80 shrink-0" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

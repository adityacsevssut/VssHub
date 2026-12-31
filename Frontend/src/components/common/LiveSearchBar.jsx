'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Search, Star, X } from 'lucide-react';
import { useFyvora } from '@/context/FyvoraContext';
import { findStoreCategory } from '@/data/categories';
import { useEscapeKey } from '@/hooks/useOutsideDismiss';
import { useDebounce } from '@/hooks/useDebounce';
import { QUICK_SEARCH_TOPICS, searchCatalog } from '@/lib/catalogService';
import { resolveFreelancerPortrait } from '@/utils/freelancer';

export default function LiveSearchBar({
  placeholder = 'Search coding kits, resumes, PPTs...',
  className = '',
}) {
  const {
    products,
    freelancers,
    heroQuery,
    setHeroQuery,
    openProductPage,
    openCategoryPage,
    openCustomTemplatePage,
    openFreelancerDetailsPage,
  } = useFyvora();

  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const closeTimerRef = useRef(null);
  const modalInputRef = useRef(null);

  const openPopup = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsVisible(true);
        modalInputRef.current?.focus({ preventScroll: true });
      });
    });
  };

  const closePopup = () => {
    setIsVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsMounted(false);
      closeTimerRef.current = null;
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [isMounted]);

  useEscapeKey(() => {
    if (isMounted) closePopup();
  });

  const debouncedQuery = useDebounce(heroQuery, 220);

  const results = useMemo(
    () => searchCatalog(debouncedQuery, { products, freelancers }),
    [debouncedQuery, products, freelancers]
  );

  const categoryServiceCards = useMemo(() => {
    const cards = [];
    const maxLen = Math.max(
      results.categories.length,
      results.customServices.length
    );
    for (let i = 0; i < maxLen; i += 1) {
      const cat = results.categories[i];
      const svc = results.customServices[i];
      if (cat) {
        cards.push({
          key: `cat-${cat.id}`,
          kindLabel: 'Category',
          name: cat.name,
          image: cat.image,
          onSelect: () => openCategoryPage(cat.id),
        });
      }
      if (svc) {
        cards.push({
          key: `svc-${svc.id}`,
          kindLabel: 'Service',
          name: svc.name,
          image: svc.image,
          onSelect: () => openCustomTemplatePage(svc.id),
        });
      }
    }
    return cards;
  }, [
    results.categories,
    results.customServices,
    openCategoryPage,
    openCustomTemplatePage,
  ]);

  const runSelection = (fn) => {
    setIsVisible(false);
    setIsMounted(false);
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    fn();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!heroQuery.trim()) {
      modalInputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (results.products[0]) {
      runSelection(() => openProductPage(results.products[0]));
      return;
    }
    if (categoryServiceCards[0]) {
      runSelection(categoryServiceCards[0].onSelect);
      return;
    }
    if (results.freelancers[0]) {
      runSelection(() => openFreelancerDetailsPage(results.freelancers[0]));
    }
  };

  const trimmedQuery = heroQuery.trim();

  return (
    <>
      {/* Hero Trigger Pill (does not scroll page when opened) */}
      <div className={className}>
        <button
          type="button"
          onClick={openPopup}
          aria-label="Open Fyvora search"
          aria-haspopup="dialog"
          aria-expanded={isMounted}
          className="w-full bg-white/95 backdrop-blur-md border border-[#e5eeee] hover:border-[#5cbdb9] rounded-full p-1.5 pl-4 sm:pl-5 shadow-md flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer"
        >
          <span className="flex items-center gap-2.5 min-w-0 flex-1">
            <Search className="w-4 h-4 text-[#5cbdb9] shrink-0" />
            <span
              className={`text-sm truncate ${
                trimmedQuery ? 'text-slate-800 font-medium' : 'text-slate-400'
              }`}
            >
              {trimmedQuery || placeholder}
            </span>
          </span>
          <span className="shrink-0 px-4 sm:px-6 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors">
            Search
          </span>
        </button>
      </div>

      {/* Centered Smooth Pop-Up Search Overlay */}
      {isMounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Fyvora"
            className="fixed inset-0 z-[65] flex items-center justify-center p-4 sm:p-6"
          >
            {/* Backdrop */}
            <div
              onClick={closePopup}
              className={`fixed inset-0 bg-slate-900/45 backdrop-blur-[3px] transition-opacity duration-200 ease-out ${
                isVisible ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />

            {/* Centered Modal Box */}
            <div
              className={`relative z-10 w-full max-w-xl rounded-2xl bg-white border border-[#dceae8] shadow-[0_24px_60px_-18px_rgba(15,23,42,0.28)] overflow-hidden transition-all duration-200 ease-out ${
                isVisible
                  ? 'opacity-100 scale-100 translate-y-0'
                  : 'opacity-0 scale-[0.97] translate-y-2'
              }`}
            >
              <div className="h-1 w-full bg-gradient-to-r from-[#2f7572] via-[#5cbdb9] to-[#fbe3e8]" />

              {/* Search Input Header with Clear & Close Cross */}
              <form
                onSubmit={handleSubmit}
                className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 flex items-center gap-2.5 bg-[#fafdfd]"
              >
                <Search className="w-4 h-4 text-[#2f7572] shrink-0" />
                <input
                  ref={modalInputRef}
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={placeholder}
                  aria-label="Search templates, categories, services, and freelancers"
                  className="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                />

                {trimmedQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroQuery('');
                      modalInputRef.current?.focus({ preventScroll: true });
                    }}
                    className="px-2 py-1 rounded-md text-xs font-medium text-slate-400 hover:text-[#2f7572] hover:bg-[#ebf6f5] transition-colors shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  onClick={closePopup}
                  aria-label="Close search"
                  title="Close"
                  className="p-1.5 rounded-full bg-slate-100 hover:bg-[#ebf6f5] text-slate-500 hover:text-[#2f7572] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>

              {/* Centered Results Body */}
              <div className="max-h-[60vh] overflow-y-auto thin-scrollbar">
                {!trimmedQuery ? (
                  <div className="px-5 py-7 text-center space-y-3">
                    <p className="text-xs font-medium text-slate-500">
                      Popular searches
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {QUICK_SEARCH_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            setHeroQuery(topic);
                            modalInputRef.current?.focus({ preventScroll: true });
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-50 hover:bg-[#ebf6f5] border border-slate-200/80 hover:border-[#cde4e1] text-xs font-medium text-slate-700 hover:text-[#2f7572] transition-colors cursor-pointer"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : results.totalCount === 0 ? (
                  <div className="py-10 px-5 text-center space-y-1.5">
                    <p className="text-sm font-semibold text-slate-800">
                      No results for &ldquo;{trimmedQuery}&rdquo;
                    </p>
                    <p className="text-xs text-slate-500">
                      Try searching Resume, PPT, DSA Notes, Free, React, or Poster.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {/* Section 1: Templates */}
                    {results.products.length > 0 && (
                      <section className="py-2">
                        <p className="px-4 sm:px-5 pt-1 pb-1.5 text-[11px] font-semibold text-slate-400">
                          Templates
                        </p>
                        <div className="divide-y divide-slate-100/80">
                          {results.products.map((item) => {
                            const cat = findStoreCategory(item.categoryId);
                            const isFree = Number(item.price) === 0;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                  runSelection(() => openProductPage(item))
                                }
                                className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    className="w-10 h-10 rounded-lg object-cover border border-slate-200/80 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                      {item.title}
                                    </p>
                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {cat?.name || 'Template'} ·{' '}
                                      {item.format || 'Digital'}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 text-xs font-semibold tabular-nums ${
                                    isFree
                                      ? 'px-2.5 py-0.5 rounded-md bg-[#ebf6f5] text-[#2f7572]'
                                      : 'text-[#2f7572]'
                                  }`}
                                >
                                  {isFree ? 'Free' : `₹${item.price}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* Section 2: Categories & Services in Same Row (Two Cards) */}
                    {categoryServiceCards.length > 0 && (
                      <section className="p-4 sm:px-5">
                        <p className="pb-2.5 text-[11px] font-semibold text-slate-400">
                          Categories &amp; Services
                        </p>
                        <div
                          className={`grid gap-2.5 ${
                            categoryServiceCards.length > 1
                              ? 'grid-cols-2'
                              : 'grid-cols-1'
                          }`}
                        >
                          {categoryServiceCards.map((card) => (
                            <button
                              key={card.key}
                              type="button"
                              onClick={() => runSelection(card.onSelect)}
                              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/75 hover:bg-[#ebf6f5]/60 hover:border-[#cde4e1] transition-colors text-left min-w-0 cursor-pointer"
                            >
                              <img
                                src={card.image}
                                alt={card.name}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200/70 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-medium text-slate-400 leading-none mb-1">
                                  {card.kindLabel}
                                </p>
                                <p className="text-xs sm:text-[13px] font-semibold text-slate-900 truncate leading-tight">
                                  {card.name}
                                </p>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Section 3: Freelancers */}
                    {results.freelancers.length > 0 && (
                      <section className="py-2">
                        <p className="px-4 sm:px-5 pt-1 pb-1.5 text-[11px] font-semibold text-slate-400">
                          Freelancers
                        </p>
                        <div className="divide-y divide-slate-100/80">
                          {results.freelancers.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() =>
                                runSelection(() => openFreelancerDetailsPage(f))
                              }
                              className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={resolveFreelancerPortrait(f)}
                                  alt={f.name}
                                  className="w-10 h-10 rounded-full object-cover object-top border border-slate-200/80 shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                    {f.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                    {f.role} · {f.college}
                                  </p>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 shrink-0 tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                <span>{Number(f.rating || 5).toFixed(1)}</span>
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

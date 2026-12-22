'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ChevronRight, Search, Star, X } from 'lucide-react';
import { useFyvora } from '@/context/FyvoraContext';
import { findStoreCategory } from '@/data/categories';
import { useEscapeKey, useOutsideDismiss } from '@/hooks/useOutsideDismiss';
import { QUICK_SEARCH_TOPICS, searchCatalog } from '@/lib/catalogService';
import { resolveFreelancerPortrait } from '@/utils/freelancer';

export default function LiveSearchBar({
  direction = 'up',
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
    setDetailFreelancer,
  } = useFyvora();

  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEscapeKey(() => {
    if (isOpen) setIsOpen(false);
  });

  useOutsideDismiss(isOpen, [
    {
      open: isOpen,
      ref: wrapperRef,
      onClose: () => setIsOpen(false),
    },
  ]);

  const results = useMemo(
    () => searchCatalog(heroQuery, { products, freelancers }),
    [heroQuery, products, freelancers]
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
  }, [results.categories, results.customServices, openCategoryPage, openCustomTemplatePage]);

  const runSelection = (fn) => {
    setIsOpen(false);
    fn();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!heroQuery.trim()) {
      setIsOpen(true);
      inputRef.current?.focus();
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
      runSelection(() => setDetailFreelancer(results.freelancers[0]));
      return;
    }
    setIsOpen(true);
  };

  const trimmedQuery = heroQuery.trim();
  const dropdownPositionClass =
    direction === 'up'
      ? 'bottom-full mb-2.5 left-0 right-0'
      : 'top-full mt-2 left-0 right-0';

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <form
        onSubmit={handleSubmit}
        className="w-full bg-white/95 backdrop-blur-md border border-[#e5eeee] rounded-full p-1.5 pl-4 sm:pl-5 shadow-md flex items-center gap-2"
      >
        <Search className="w-4 h-4 text-[#5cbdb9] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={heroQuery}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setHeroQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search Fyvora templates, notes, and freelancers"
          aria-expanded={isOpen}
          className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none min-w-0"
        />

        {trimmedQuery && (
          <button
            type="button"
            onClick={() => {
              setHeroQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-1 rounded-full text-slate-400 hover:text-[#2f7572] hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="submit"
          className="shrink-0 px-4 sm:px-6 py-2.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
        >
          Search
        </button>
      </form>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute ${dropdownPositionClass} z-50 rounded-xl bg-white border border-slate-200/90 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)] overflow-hidden`}
        >
          {!trimmedQuery ? (
            <div className="p-3.5 sm:p-4 space-y-2.5">
              <p className="text-xs font-medium text-slate-500">
                Popular searches
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SEARCH_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setHeroQuery(topic);
                      inputRef.current?.focus();
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-50 hover:bg-[#ebf6f5] border border-slate-200/80 hover:border-[#cde4e1] text-xs font-medium text-slate-700 hover:text-[#2f7572] transition-colors cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          ) : results.totalCount === 0 ? (
            <div className="py-5 px-4 text-center space-y-1">
              <p className="text-sm font-medium text-slate-800">
                No results for &ldquo;{trimmedQuery}&rdquo;
              </p>
              <p className="text-xs text-slate-500">
                Try Resume, PPT, DSA Notes, Free, React, or Poster.
              </p>
            </div>
          ) : (
            <div className="max-h-[360px] sm:max-h-[400px] overflow-y-auto thin-scrollbar divide-y divide-slate-100">
              {/* Section 1: Templates */}
              {results.products.length > 0 && (
                <section className="py-1.5">
                  <p className="px-3.5 pt-1 pb-1.5 text-[11px] font-semibold text-slate-400">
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
                          onClick={() => runSelection(() => openProductPage(item))}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200/80 shrink-0"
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

              {/* Section 2: Category & Service in Same Row (Two Cards) */}
              {categoryServiceCards.length > 0 && (
                <section className="p-3 sm:px-3.5">
                  <p className="pb-2 text-[11px] font-semibold text-slate-400">
                    Categories &amp; Services
                  </p>
                  <div
                    className={`grid gap-2 ${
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
                        className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200/80 bg-slate-50/75 hover:bg-[#ebf6f5]/60 hover:border-[#cde4e1] transition-colors text-left min-w-0 cursor-pointer"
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
                          <p className="text-xs font-semibold text-slate-900 truncate leading-tight">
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
                <section className="py-1.5">
                  <p className="px-3.5 pt-1 pb-1.5 text-[11px] font-semibold text-slate-400">
                    Freelancers
                  </p>
                  <div className="divide-y divide-slate-100/80">
                    {results.freelancers.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          runSelection(() => setDetailFreelancer(f))
                        }
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolveFreelancerPortrait(f)}
                            alt={f.name}
                            className="w-9 h-9 rounded-full object-cover object-top border border-slate-200/80 shrink-0"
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
      )}
    </div>
  );
}

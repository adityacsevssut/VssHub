'use client';

import React from 'react';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import { CATEGORIES } from '@/data/categories';

export default function ShopCatalogView({
  products,
  cart = [],
  purchasedProductIds = [],
  displayedProducts,
  categoryCounts,
  shopSearch,
  setShopSearch,
  shopCategoryFilter,
  setShopCategoryFilter,
  budgetFilter,
  setBudgetFilter,
  sortBy,
  setSortBy,
  goHome,
  backLabel = 'Back to Home',
  openProductPage,
  addToCart,
}) {
  return (
    <main className="flex-1 pt-20 sm:pt-24 pb-16">
      <div className="bg-[#ebf6f5] border-b border-[#dceae8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <BackButton onClick={() => goHome()} label={backLabel} className="mb-4" />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#2f7572]">
                Fyvora Student Store
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Curated coding resources, resume kits, PPT decks & developer portfolios. Use code{' '}
                <span className="font-semibold text-[#2f7572]">FYVORA10</span> at checkout.
              </p>
            </div>
            {products.length > 0 && (
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#5cbdb9] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shopSearch}
                  onChange={(e) => setShopSearch(e.target.value)}
                  placeholder={`Search all ${products.length} student items...`}
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#dceae8] text-sm focus:outline-none focus:border-[#5cbdb9]"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {products.length === 0 ? (
          <div className="lg:col-span-12">
            <EmptyPageNotice
              image="/images/banners/hero-desktop.jpg"
              imageAlt="Fyvora Student Store"
              text="Store items arriving soon."
            />
          </div>
        ) : (
        <>
        {/* Left Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="border border-[#e5eeee] rounded-xl p-4 bg-white">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f7572] mb-3">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5cbdb9]" />
              Categories
            </div>
            <div className="space-y-1">
              <button
                onClick={() => setShopCategoryFilter('all')}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                  shopCategoryFilter === 'all'
                    ? 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>All Categories</span>
                <span>{products.length}</span>
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setShopCategoryFilter(cat.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-start justify-between gap-2 transition-colors ${
                    shopCategoryFilter === cat.id
                      ? 'bg-[#ebf6f5] text-[#2f7572] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="leading-snug">{cat.name}</span>
                  <span className="shrink-0">{categoryCounts[cat.id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border border-[#e5eeee] rounded-xl p-4 bg-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2f7572] mb-3">
              Student Budget
            </p>
            <div className="space-y-1.5">
              {[
                { id: 'all', label: 'All Prices' },
                { id: 'free', label: 'Free Resources' },
                { id: 'under100', label: 'Under ₹100' },
                { id: '100to129', label: '₹100 – ₹129' },
                { id: '130plus', label: '₹130 & Above' },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBudgetFilter(b.id)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    budgetFilter === b.id
                      ? 'bg-[#fbe3e8] text-[#2f7572] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#e5eeee]">
            <p className="text-sm text-slate-600">
              Showing{' '}
              <span className="font-semibold text-slate-900">
                {displayedProducts.length}
              </span>{' '}
              items
            </p>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3.5 py-1.5 rounded-full border border-[#dceae8] text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:border-[#5cbdb9]"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {displayedProducts.length === 0 ? (
            <div className="text-center py-16 border border-[#e5eeee] rounded-xl bg-[#fafdfd]">
              <p className="text-sm font-semibold text-slate-800">
                No matching campus items found.
              </p>
              <button
                onClick={() => {
                  setShopSearch('');
                  setShopCategoryFilter('all');
                  setBudgetFilter('all');
                }}
                className="mt-4 px-5 py-2 rounded-full bg-[#fbe3e8] text-[#2f7572] text-xs font-semibold"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {displayedProducts.map((item) => {
                const isFreeItem = Number(item.price) === 0;
                const isInCart = cart.some((c) => c.id === item.id);
                const isPurchased = purchasedProductIds.includes(item.id);
                return (
                <div
                  key={item.id}
                  className="group bg-white border border-[#e5eeee] rounded-xl overflow-hidden flex flex-col hover:border-[#5cbdb9] transition-colors"
                >
                  <div
                    onClick={() => openProductPage(item)}
                    className="relative h-44 bg-[#ebf6f5] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#2f7572] text-[11px] font-semibold border border-[#e5eeee]">
                      {item.badge}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                        <span>{item.format}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Star className="w-3.5 h-3.5 fill-[#5cbdb9] text-[#5cbdb9]" />
                          {item.rating}
                        </span>
                      </div>
                      <h3
                        onClick={() => openProductPage(item)}
                        className="text-sm font-semibold text-slate-900 leading-snug hover:text-[#2f7572] cursor-pointer"
                      >
                        {item.title}
                      </h3>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#eef5f4] flex items-center justify-between">
                      {isFreeItem ? (
                        <button
                          type="button"
                          onClick={() => openProductPage(item)}
                          className="w-full py-2 px-4 rounded-full bg-[#ebf6f5] hover:bg-[#dcefed] border border-[#cde4e1] hover:border-[#2f7572] text-[#2f7572] text-xs font-bold text-center transition-colors cursor-pointer"
                        >
                          Free
                        </button>
                      ) : (
                        <>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base font-bold text-[#2f7572]">
                              ₹{item.price}
                            </span>
                            {item.originalPrice > item.price && (
                              <span className="text-xs text-slate-400 line-through">
                                ₹{item.originalPrice}
                              </span>
                            )}
                          </div>
                          {isPurchased ? (
                            <button
                              type="button"
                              onClick={() => openProductPage(item)}
                              className="px-3.5 py-1.5 rounded-full bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Purchased
                            </button>
                          ) : isInCart ? (
                            <span className="px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-[#2f7572] text-xs font-semibold">
                              Added to bag
                            </span>
                          ) : (
                            <button
                              onClick={() => addToCart(item)}
                              className="px-3.5 py-1.5 rounded-full bg-[#fbe3e8] hover:bg-[#f6d3db] text-[#2f7572] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Add to Bag
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
        </>
        )}
      </div>
    </main>
  );
}

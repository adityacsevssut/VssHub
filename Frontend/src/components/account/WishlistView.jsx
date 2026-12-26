'use client';

import React from 'react';
import {
  Check,
  Download,
  Heart,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import ProtectedImage from '@/components/common/ProtectedImage';

export default function WishlistView({
  wishlistProducts = [],
  cartIds = [],
  purchasedProductIds = [],
  backLabel = 'Back to Home',
  goBack,
  goHome,
  openProductPage,
  openBag,
  addToCart,
  downloadFreeProduct,
  toggleWishlist,
}) {
  const inCartSet = new Set(cartIds);
  const purchasedSet = new Set(purchasedProductIds);

  return (
    <main className="flex-1 bg-[#f7faf9] pb-16">
      {/* Classic Page Header */}
      <div className="bg-white border-b border-[#e5eeee]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <BackButton
            onClick={goBack}
            label={backLabel}
            variant="box"
            className="mb-4"
          />

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5cbdb9]">
                Saved Items
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                Wishlist
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Templates and resources you saved to revisit or download later.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ebf6f5] border border-[#cde4e1] text-xs font-semibold text-[#2f7572]">
              <Heart className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>
                {wishlistProducts.length}{' '}
                {wishlistProducts.length === 1 ? 'Saved Item' : 'Saved Items'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {wishlistProducts.length === 0 ? (
          <div className="bg-white border border-[#dceae8] rounded-xl px-6 py-12 sm:py-16 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full border border-[#dceae8] bg-[#fafdfd] flex items-center justify-center text-[#2f7572]">
              <Heart className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                Your wishlist is empty
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                Tap the heart icon on any template or resource to save it here for quick access.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => goHome('services-section')}
                className="px-6 py-2.5 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Templates
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {wishlistProducts.map((item) => {
              const isFree = Number(item.price) === 0;
              const isPurchased = purchasedSet.has(item.id);
              const isInBag = inCartSet.has(item.id);

              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#dceae8] hover:border-[#b9d4d0] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div
                      onClick={() => openProductPage(item)}
                      onContextMenu={(e) => e.preventDefault()}
                      className="w-20 h-16 sm:w-24 sm:h-20 rounded-lg border border-[#e5eeee] bg-[#f8fbfb] overflow-hidden shrink-0 cursor-pointer protected-media"
                    >
                      <ProtectedImage
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {item.format || 'Editable File'}
                      </p>
                      <h2
                        onClick={() => openProductPage(item)}
                        className="text-sm sm:text-base font-semibold text-slate-900 hover:text-[#2f7572] transition-colors cursor-pointer line-clamp-2"
                      >
                        {item.title}
                      </h2>
                      <div className="flex items-center gap-2 text-xs sm:text-sm">
                        {isFree ? (
                          <span className="font-semibold text-[#2f7572]">
                            Free
                          </span>
                        ) : (
                          <>
                            <span className="font-semibold text-slate-900">
                              ₹{item.price}
                            </span>
                            {item.originalPrice &&
                              item.originalPrice > item.price && (
                                <span className="text-xs text-slate-400 line-through">
                                  ₹{item.originalPrice}
                                </span>
                              )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#edf4f3]">
                    {isFree || isPurchased ? (
                      <button
                        type="button"
                        onClick={() => downloadFreeProduct(item)}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{isPurchased ? 'Download' : 'Free'}</span>
                      </button>
                    ) : isInBag ? (
                      <button
                        type="button"
                        onClick={() => openBag?.()}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-lg border border-[#2f7572] bg-[#ebf6f5] text-[#2f7572] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Added to Bag</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleWishlist(item)}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="px-3.5 py-2 rounded-lg border border-[#e3ecea] hover:border-rose-200 hover:bg-rose-50/60 text-xs sm:text-sm font-medium text-slate-600 hover:text-rose-600 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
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

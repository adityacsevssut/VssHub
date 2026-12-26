'use client';

import React from 'react';
import WishlistView from '@/components/account/WishlistView';
import BackButton from '@/components/common/BackButton';
import { useFyvora } from '@/context/FyvoraContext';

export default function WishlistPage() {
  const {
    currentUser,
    wishlistProducts,
    cart,
    purchasedProductIds,
    previousPath,
    goBack,
    goHome,
    openLoginPage,
    openProductPage,
    setBagOpen,
    addToCart,
    downloadFreeProduct,
    toggleWishlist,
  } = useFyvora();

  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  if (!currentUser) {
    return (
      <main className="flex-1 py-12 px-4 bg-[#f7faf9] flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#dceae8] rounded-xl p-6 sm:p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Sign In Required</h1>
          <p className="text-sm text-slate-500">
            Log in with Google to view your saved wishlist items.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <BackButton
              onClick={() => goBack('/')}
              label={backLabel}
              variant="box"
            />
            <button
              type="button"
              onClick={() => openLoginPage('login', '/wishlist')}
              className="px-5 py-2 rounded-lg bg-[#2f7572] hover:bg-[#245e5b] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Go to Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <WishlistView
      wishlistProducts={wishlistProducts}
      cartIds={cart.map((c) => c.id)}
      purchasedProductIds={purchasedProductIds}
      backLabel={backLabel}
      goBack={() => goBack('/')}
      goHome={goHome}
      openProductPage={openProductPage}
      openBag={() => setBagOpen(true)}
      addToCart={addToCart}
      downloadFreeProduct={downloadFreeProduct}
      toggleWishlist={toggleWishlist}
    />
  );
}

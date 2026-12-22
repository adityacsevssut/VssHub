'use client';

import React, { useEffect, useRef, useState } from 'react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import ProductDetailsView from '@/components/store/ProductDetailsView';
import { useFyvora } from '@/context/FyvoraContext';
import { findStoreCategory } from '@/data/categories';
import { getProductById } from '@/lib/catalogService';

export default function ProductRouteContainer({
  productId,
  fallbackCategorySlug = null,
  defaultFallback = '/#services-section',
}) {
  const {
    products,
    wishlistedProducts,
    cart,
    purchasedProductIds,
    totalItems,
    setBagOpen,
    toggleWishlist,
    downloadFreeProduct,
    addToCart,
    openProductPage,
    goBack,
  } = useFyvora();

  const selectedProduct = getProductById(productId, products);
  const [productImgIndex, setProductImgIndex] = useState(0);
  const productSwipeRef = useRef(null);

  useEffect(() => {
    setProductImgIndex(0);
  }, [selectedProduct?.id]);

  const resolvedCategory =
    (fallbackCategorySlug && findStoreCategory(fallbackCategorySlug)) ||
    (selectedProduct && findStoreCategory(selectedProduct.categoryId)) ||
    null;

  const resolvedFallbackUrl = fallbackCategorySlug
    ? `/store/${fallbackCategorySlug}`
    : resolvedCategory
      ? `/store/${resolvedCategory.slug}`
      : defaultFallback;

  const handleBack = () => {
    goBack(resolvedFallbackUrl);
  };

  if (!selectedProduct) {
    return (
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <BackButton onClick={handleBack} label="Back" className="mb-5" />
        <EmptyPageNotice
          image={resolvedCategory?.image || '/images/banners/hero-desktop.jpg'}
          imageAlt={resolvedCategory?.name || 'Fyvora Store'}
          text="Item arriving soon."
        />
      </main>
    );
  }

  return (
    <ProductDetailsView
      selectedProduct={selectedProduct}
      products={products}
      productImgIndex={productImgIndex}
      setProductImgIndex={setProductImgIndex}
      productSwipeRef={productSwipeRef}
      wishlistedProducts={wishlistedProducts}
      cart={cart}
      purchasedProductIds={purchasedProductIds}
      totalItems={totalItems}
      goBackFromProduct={handleBack}
      setBagOpen={setBagOpen}
      toggleWishlist={toggleWishlist}
      downloadFreeProduct={downloadFreeProduct}
      addToCart={addToCart}
      openProductPage={openProductPage}
    />
  );
}

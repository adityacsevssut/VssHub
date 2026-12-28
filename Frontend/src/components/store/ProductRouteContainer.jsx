'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import BackButton from '@/components/common/BackButton';
import EmptyPageNotice from '@/components/common/EmptyPageNotice';
import ProductDetailsView from '@/components/store/ProductDetailsView';
import { useFyvora } from '@/context/FyvoraContext';
import { findStoreCategory } from '@/data/categories';
import { apiRequest } from '@/lib/apiClient';
import { getProductById } from '@/lib/catalogService';

export default function ProductRouteContainer({
  productId,
  fallbackCategorySlug = null,
  defaultFallback = '/#services-section',
}) {
  const {
    products,
    productsLoading,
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

  const contextProduct = getProductById(productId, products);
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [singleLoading, setSingleLoading] = useState(false);

  useEffect(() => {
    if (contextProduct || !productId || productsLoading) {
      setFetchedProduct(null);
      setSingleLoading(false);
      return undefined;
    }
    let cancelled = false;
    setSingleLoading(true);
    apiRequest(`/products/${encodeURIComponent(productId)}`, {
      skipAuthRefresh: true,
    })
      .then((res) => {
        if (!cancelled) {
          setFetchedProduct(res?.data?.product || null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedProduct(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSingleLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [contextProduct, productId, productsLoading]);

  const selectedProduct = contextProduct || fetchedProduct;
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

  if (!selectedProduct && (productsLoading || singleLoading)) {
    return (
      <main className="flex-1 py-16 px-4 max-w-4xl mx-auto w-full flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#2f7572]" />
        <p className="text-sm font-medium">Loading item...</p>
      </main>
    );
  }

  if (!selectedProduct) {
    return (
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <BackButton onClick={handleBack} label="Back" className="mb-5" />
        <EmptyPageNotice
          image={resolvedCategory?.image || '/images/banners/hero-desktop.jpg'}
          imageAlt={resolvedCategory?.name || 'Fyvora Store'}
          text={`This ${resolvedCategory?.name || 'item'} will be available very shortly.`}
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

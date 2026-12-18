'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import FyvoraLoader from '@/components/loaders/FyvoraLoader';
import ShopCatalogView from '@/components/store/ShopCatalogView';
import { useFyvora } from '@/context/FyvoraContext';

function ShopPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams?.get('q') || '';

  const {
    products,
    cart,
    purchasedProductIds,
    categoryCounts,
    previousPath,
    goBack,
    openProductPage,
    addToCart,
  } = useFyvora();
  const backLabel = previousPath && previousPath !== '/' ? 'Back' : 'Back to Home';

  const [shopSearch, setShopSearch] = useState(initialQuery);
  const [shopCategoryFilter, setShopCategoryFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [sortBy, setSortBy] = useState('popular');

  useEffect(() => {
    setShopSearch(initialQuery);
  }, [initialQuery]);

  const displayedProducts = useMemo(() => {
    let list = [...products];

    if (shopCategoryFilter !== 'all') {
      list = list.filter((p) => p.categoryId === shopCategoryFilter);
    }
    if (shopSearch.trim()) {
      const q = shopSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.seller || '').toLowerCase().includes(q) ||
          (p.badge || '').toLowerCase().includes(q)
      );
    }
    if (budgetFilter === 'free') {
      list = list.filter((p) => Number(p.price) === 0);
    } else if (budgetFilter === 'under100') {
      list = list.filter((p) => p.price < 100);
    } else if (budgetFilter === '100to129') {
      list = list.filter((p) => p.price >= 100 && p.price <= 129);
    } else if (budgetFilter === '130plus') {
      list = list.filter((p) => p.price >= 130);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => b.reviews - a.reviews);
    }

    return list;
  }, [products, shopCategoryFilter, shopSearch, budgetFilter, sortBy]);

  return (
    <ShopCatalogView
      products={products}
      cart={cart}
      purchasedProductIds={purchasedProductIds}
      displayedProducts={displayedProducts}
      categoryCounts={categoryCounts}
      shopSearch={shopSearch}
      setShopSearch={setShopSearch}
      shopCategoryFilter={shopCategoryFilter}
      setShopCategoryFilter={setShopCategoryFilter}
      budgetFilter={budgetFilter}
      setBudgetFilter={setBudgetFilter}
      sortBy={sortBy}
      setSortBy={setSortBy}
      goHome={() => goBack('/')}
      backLabel={backLabel}
      openProductPage={openProductPage}
      addToCart={addToCart}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<FyvoraLoader fullScreen />}>
      <ShopPageContent />
    </Suspense>
  );
}
